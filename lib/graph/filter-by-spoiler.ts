import type {
  GraphData,
  GraphEdge,
  GraphNode,
  MediaRelease,
  SpoilerCutoff,
  TextChunk,
} from "./types";

export interface FilteredGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  chunks: TextChunk[];
  nodeMap: Map<string, GraphNode>;
  hiddenNodeIds: Set<string>;
  hiddenNodes: GraphNode[];
  hiddenEdges: GraphEdge[];
  cutoffOrder: number;
}

/**
 * Builds a lookup from release ID -> numeric releaseOrder.
 */
export function buildReleaseOrderMap(releases: MediaRelease[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of releases) {
    map.set(r.id, r.releaseOrder);
  }
  return map;
}

/**
 * Resolves a spoiler cutoff ("all", "none", or a film/show ID) to a numeric order.
 */
export function resolveCutoffOrder(
  cutoff: SpoilerCutoff,
  releaseOrderMap: Map<string, number>
): number {
  if (cutoff === "all") return Number.POSITIVE_INFINITY;
  if (cutoff === "none") return 0;
  return releaseOrderMap.get(cutoff) ?? 0;
}

/**
 * Returns true if a media ID is visible under the given cutoff order.
 * Unknown media IDs default to hidden (fail-safe against spoilers).
 */
export function isRevealedAtCutoff(
  mediaId: string,
  cutoffOrder: number,
  releaseOrderMap: Map<string, number>
): boolean {
  if (cutoffOrder === Number.POSITIVE_INFINITY) return true;
  if (cutoffOrder <= 0) return false;
  const order = releaseOrderMap.get(mediaId);
  if (order === undefined) return false;
  return order <= cutoffOrder;
}

/**
 * Filters nodes, edges, and text chunks strictly by the user's spoiler cutoff.
 * - Any node whose `firstAppearance` is after `cutoff` is removed.
 * - Any edge whose `revealedAt` is after `cutoff`, or whose source/target is hidden, is removed.
 * - Any chunk whose `revealedAt` is after `cutoff`, or that references only hidden nodes, is removed.
 */
export function filterGraphBySpoiler(
  data: GraphData,
  cutoff: SpoilerCutoff
): FilteredGraph {
  const releaseOrderMap = buildReleaseOrderMap(data.releases);
  const cutoffOrder = resolveCutoffOrder(cutoff, releaseOrderMap);

  const visibleNodes: GraphNode[] = [];
  const hiddenNodes: GraphNode[] = [];
  const nodeMap = new Map<string, GraphNode>();
  const hiddenNodeIds = new Set<string>();

  for (const node of data.nodes) {
    if (isRevealedAtCutoff(node.firstAppearance, cutoffOrder, releaseOrderMap)) {
      visibleNodes.push(node);
      nodeMap.set(node.id, node);
    } else {
      hiddenNodes.push(node);
      hiddenNodeIds.add(node.id);
    }
  }

  const visibleEdges: GraphEdge[] = [];
  const hiddenEdges: GraphEdge[] = [];

  for (const edge of data.edges) {
    const endpointsVisible = nodeMap.has(edge.source) && nodeMap.has(edge.target);
    const revealed = isRevealedAtCutoff(edge.revealedAt, cutoffOrder, releaseOrderMap);
    if (endpointsVisible && revealed) {
      visibleEdges.push(edge);
    } else {
      hiddenEdges.push(edge);
    }
  }

  const visibleChunks: TextChunk[] = [];
  for (const chunk of data.chunks) {
    const revealed = isRevealedAtCutoff(chunk.revealedAt, cutoffOrder, releaseOrderMap);
    const hasVisibleNode = chunk.nodeIds.some((id) => nodeMap.has(id));
    if (revealed && hasVisibleNode) {
      visibleChunks.push({
        ...chunk,
        nodeIds: chunk.nodeIds.filter((id) => nodeMap.has(id)),
      });
    }
  }

  return {
    nodes: visibleNodes,
    edges: visibleEdges,
    chunks: visibleChunks,
    nodeMap,
    hiddenNodeIds,
    hiddenNodes,
    hiddenEdges,
    cutoffOrder,
  };
}

/**
 * Detects if a user query directly asks about entities or events that are currently
 * hidden by the spoiler cutoff, without leaking any hidden details.
 */
export function detectHiddenSpoilerMention(
  query: string,
  filtered: FilteredGraph,
  allData: GraphData
): { mentionsHidden: boolean; matchedTerms: string[] } {
  const q = query.toLowerCase();
  const matched = new Set<string>();

  // 1. Check hidden node labels & aliases (length >= 4 to avoid accidental substrings)
  for (const node of filtered.hiddenNodes) {
    const candidates = [node.label, ...(node.aliases ?? [])];
    for (const term of candidates) {
      const normalized = term.toLowerCase().trim();
      if (normalized.length >= 4 && q.includes(normalized)) {
        matched.add(term);
      }
    }
  }

  // 2. Check hidden edges where both endpoints might be mentioned or keywords match hidden chunks
  const releaseOrderMap = buildReleaseOrderMap(allData.releases);
  for (const chunk of allData.chunks) {
    const revealed = isRevealedAtCutoff(
      chunk.revealedAt,
      filtered.cutoffOrder,
      releaseOrderMap
    );
    if (revealed) continue;

    // Check if query mentions at least 2 distinct entities or key phrases from a hidden chunk
    const chunkNodeLabels = chunk.nodeIds
      .map((id) => allData.nodes.find((n) => n.id === id))
      .filter((n): n is GraphNode => Boolean(n));

    let hits = 0;
    for (const node of chunkNodeLabels) {
      const terms = [node.label, ...(node.aliases ?? [])];
      if (terms.some((t) => t.length >= 4 && q.includes(t.toLowerCase()))) {
        hits += 1;
      }
    }
    if (hits >= 2) {
      matched.add("later MCU events");
    }
  }

  return {
    mentionsHidden: matched.size > 0,
    matchedTerms: Array.from(matched),
  };
}
