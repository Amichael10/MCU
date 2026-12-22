import { createClient } from "@supabase/supabase-js";
import { google } from "@ai-sdk/google";
import { embed } from "ai";
import type { FilteredGraph } from "@/lib/graph/filter-by-spoiler";
import { getDirectNeighbors } from "@/lib/graph/paths";
import type { GraphEdge, GraphNode, TextChunk } from "@/lib/graph/types";

export interface RetrievedContext {
  chunks: TextChunk[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  source: "supabase" | "local";
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "are",
  "but",
  "not",
  "you",
  "all",
  "can",
  "had",
  "her",
  "was",
  "one",
  "our",
  "out",
  "how",
  "did",
  "get",
  "who",
  "what",
  "when",
  "where",
  "why",
  "with",
  "from",
  "that",
  "this",
  "they",
  "have",
  "been",
  "into",
  "about",
  "does",
]);

function scoreText(queryTokens: string[], rawQuery: string, target: string): number {
  const lower = target.toLowerCase();
  let score = 0;
  if (rawQuery.length >= 4 && lower.includes(rawQuery)) {
    score += 10;
  }
  for (const token of queryTokens) {
    if (lower.includes(token)) {
      score += token.length >= 5 ? 3 : 1.5;
    }
  }
  return score;
}

async function retrieveFromSupabase(
  query: string,
  filtered: FilteredGraph,
  topK: number
): Promise<TextChunk[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return null;
  }

  try {
    const embeddingModel = process.env.EMBEDDING_MODEL || "gemini-embedding-001";
    const { embedding } = await embed({
      model: google.textEmbeddingModel(embeddingModel),
      value: query,
    });

    const supabase = createClient(url, anonKey);
    const maxOrder =
      filtered.cutoffOrder === Number.POSITIVE_INFINITY
        ? 9999
        : Math.max(0, Math.floor(filtered.cutoffOrder));

    const { data, error } = await supabase.rpc("match_mcu_chunks", {
      query_embedding: embedding,
      max_release_order: maxOrder,
      match_count: topK,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }

    return data
      .map((row: Record<string, unknown>) => ({
        id: String(row.id),
        nodeIds: Array.isArray(row.node_ids)
          ? (row.node_ids as string[]).filter((id) => filtered.nodeMap.has(id))
          : [],
        text: String(row.text ?? ""),
        sourceUrl: String(row.source_url ?? ""),
        revealedAt: String(row.revealed_at ?? ""),
      }))
      .filter((c: TextChunk) => c.nodeIds.length > 0 && c.text.length > 0);
  } catch {
    return null;
  }
}

/**
 * Retrieves top-k spoiler-filtered chunks (via Supabase pgvector when configured,
 * otherwise via local lexical scoring) plus matching nodes and 1-hop graph neighbors.
 */
export async function retrieveContext(
  query: string,
  filtered: FilteredGraph,
  topK = 8
): Promise<RetrievedContext> {
  const rawQuery = query.toLowerCase().trim();
  const queryTokens = tokenize(query);

  let chunks: TextChunk[] = [];
  let source: "supabase" | "local" = "local";

  const remoteChunks = await retrieveFromSupabase(query, filtered, topK);
  if (remoteChunks && remoteChunks.length > 0) {
    chunks = remoteChunks;
    source = "supabase";
  } else {
    // Local lexical scoring over spoiler-filtered chunks
    const scoredChunks = filtered.chunks
      .map((chunk) => ({
        chunk,
        score: scoreText(queryTokens, rawQuery, chunk.text),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
    chunks = scoredChunks.map((x) => x.chunk);
  }

  // Score visible nodes directly by label, aliases, and description
  const scoredNodes = filtered.nodes
    .map((node) => {
      const haystack = [
        node.label,
        ...(node.aliases ?? []),
        node.shortDescription,
        node.longDescription,
      ].join(" ");
      let score = scoreText(queryTokens, rawQuery, haystack);
      // Extra boost for direct label/alias match
      const nameMatches = [node.label, ...(node.aliases ?? [])].some(
        (name) => name.length >= 3 && rawQuery.includes(name.toLowerCase())
      );
      if (nameMatches) score += 18;
      return { node, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  // Collect seed node IDs from top chunks + top matched nodes
  const seedNodeIds = new Set<string>();
  for (const c of chunks) {
    for (const id of c.nodeIds) {
      if (filtered.nodeMap.has(id)) seedNodeIds.add(id);
    }
  }
  for (const { node } of scoredNodes.slice(0, 8)) {
    seedNodeIds.add(node.id);
  }

  // Expand 1-hop neighbors for rich graph context (capped to keep prompt crisp)
  const expandedNodeIds = new Set<string>(seedNodeIds);
  const relevantEdgeIds = new Set<string>();

  for (const id of Array.from(seedNodeIds).slice(0, 6)) {
    const { neighborIds, edgeIds } = getDirectNeighbors(id, filtered.edges);
    for (const nid of neighborIds) {
      if (expandedNodeIds.size < 28 && filtered.nodeMap.has(nid)) {
        expandedNodeIds.add(nid);
      }
    }
    for (const eid of edgeIds) {
      relevantEdgeIds.add(eid);
    }
  }

  const nodes = Array.from(expandedNodeIds)
    .map((id) => filtered.nodeMap.get(id))
    .filter((n): n is GraphNode => Boolean(n));

  const edges = filtered.edges
    .filter(
      (e) =>
        relevantEdgeIds.has(e.id) &&
        expandedNodeIds.has(e.source) &&
        expandedNodeIds.has(e.target)
    )
    .slice(0, 40);

  return { chunks, nodes, edges, source };
}
