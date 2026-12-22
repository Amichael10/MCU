/**
 * Embeds text chunks from /data/graph.json using Gemini embeddings and upserts
 * releases, nodes, edges, and embedded chunks into Supabase (Postgres + pgvector).
 *
 * Requires: GOOGLE_GENERATIVE_AI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Usage: pnpm pipeline:embed
 */

import fs from "node:fs/promises";
import path from "node:path";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createClient } from "@supabase/supabase-js";
import { embedMany } from "ai";
import { GraphDataSchema } from "../lib/graph/types";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");

async function main() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!apiKey || !supabaseUrl || !serviceKey) {
    console.error(
      "Missing required env vars: GOOGLE_GENERATIVE_AI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
    );
    process.exit(1);
  }

  const data = GraphDataSchema.parse(
    JSON.parse(await fs.readFile(GRAPH_PATH, "utf8"))
  );

  const google = createGoogleGenerativeAI({ apiKey });
  const embeddingModel = process.env.EMBEDDING_MODEL || "gemini-embedding-001";
  const supabase = createClient(supabaseUrl, serviceKey);

  console.log(`Upserting ${data.releases.length} releases...`);
  await supabase.from("mcu_releases").upsert(
    data.releases.map((r) => ({
      id: r.id,
      title: r.title,
      year: r.year,
      release_order: r.releaseOrder,
      phase: r.phase,
      saga: r.saga,
      kind: r.kind,
      in_scope_for_v1: r.inScopeForV1,
    }))
  );

  console.log(`Upserting ${data.nodes.length} nodes...`);
  await supabase.from("mcu_nodes").upsert(
    data.nodes.map((n) => ({
      id: n.id,
      type: n.type,
      label: n.label,
      aliases: n.aliases ?? [],
      short_description: n.shortDescription,
      long_description: n.longDescription,
      image_url: n.imageUrl ?? null,
      release_order: n.releaseOrder ?? null,
      in_universe_date: n.inUniverseDate ?? null,
      phase: n.phase,
      saga: n.saga,
      first_appearance: n.firstAppearance,
      spoiler_level: n.spoilerLevel,
      source_url: n.sourceUrl,
      source_license: n.sourceLicense,
    }))
  );

  console.log(`Upserting ${data.edges.length} edges...`);
  await supabase.from("mcu_edges").upsert(
    data.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
      label: e.label ?? null,
      evidence: e.evidence,
      source_url: e.sourceUrl,
      revealed_at: e.revealedAt,
    }))
  );

  console.log(`Generating embeddings for ${data.chunks.length} chunks via ${embeddingModel}...`);
  const { embeddings } = await embedMany({
    model: google.textEmbeddingModel(embeddingModel),
    values: data.chunks.map((c) => c.text),
  });

  const rows = data.chunks.map((c, idx) => ({
    id: c.id,
    node_ids: c.nodeIds,
    text: c.text,
    source_url: c.sourceUrl,
    revealed_at: c.revealedAt,
    embedding: embeddings[idx],
  }));

  const { error } = await supabase.from("mcu_text_chunks").upsert(rows);
  if (error) {
    throw error;
  }

  console.log(`Successfully upserted ${rows.length} embedded chunks to Supabase.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
