/**
 * Merges reviewed JSON files from /data/extracted into /data/graph.json
 * and runs strict integrity validation:
 *  - Zod schema compliance
 *  - Unique node, edge, and chunk IDs
 *  - No orphan edges (both source and target must exist)
 *  - Every node firstAppearance & every edge/chunk revealedAt references a known release
 *
 * Usage: pnpm pipeline:seed
 */

import fs from "node:fs/promises";
import path from "node:path";
import {
  GraphDataSchema,
  type GraphData,
  type GraphEdge,
  type GraphNode,
  type TextChunk,
} from "../lib/graph/types";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");
const EXTRACTED_DIR = path.join(process.cwd(), "data", "extracted");

export function validateGraphIntegrity(data: GraphData): string[] {
  const errors: string[] = [];
  const releaseIds = new Set(data.releases.map((r) => r.id));
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  const chunkIds = new Set<string>();

  for (const node of data.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node ID: ${node.id}`);
    }
    nodeIds.add(node.id);
    if (!releaseIds.has(node.firstAppearance)) {
      errors.push(
        `Node ${node.id} has unknown firstAppearance: ${node.firstAppearance}`
      );
    }
  }

  for (const edge of data.edges) {
    if (edgeIds.has(edge.id)) {
      errors.push(`Duplicate edge ID: ${edge.id}`);
    }
    edgeIds.add(edge.id);
    if (!nodeIds.has(edge.source)) {
      errors.push(`Orphan edge ${edge.id}: missing source ${edge.source}`);
    }
    if (!nodeIds.has(edge.target)) {
      errors.push(`Orphan edge ${edge.id}: missing target ${edge.target}`);
    }
    if (!releaseIds.has(edge.revealedAt)) {
      errors.push(`Edge ${edge.id} has unknown revealedAt: ${edge.revealedAt}`);
    }
  }

  for (const chunk of data.chunks) {
    if (chunkIds.has(chunk.id)) {
      errors.push(`Duplicate chunk ID: ${chunk.id}`);
    }
    chunkIds.add(chunk.id);
    if (!releaseIds.has(chunk.revealedAt)) {
      errors.push(`Chunk ${chunk.id} has unknown revealedAt: ${chunk.revealedAt}`);
    }
    for (const nid of chunk.nodeIds) {
      if (!nodeIds.has(nid)) {
        errors.push(`Chunk ${chunk.id} references unknown node: ${nid}`);
      }
    }
  }

  return errors;
}

async function main() {
  const baseRaw = JSON.parse(await fs.readFile(GRAPH_PATH, "utf8"));
  const base = GraphDataSchema.parse(baseRaw);

  const nodeMap = new Map<string, GraphNode>(base.nodes.map((n) => [n.id, n]));
  const edgeMap = new Map<string, GraphEdge>(base.edges.map((e) => [e.id, e]));
  const chunkMap = new Map<string, TextChunk>(base.chunks.map((c) => [c.id, c]));

  const extractedFiles = (await fs.readdir(EXTRACTED_DIR).catch(() => [])).filter(
    (f) => f.endsWith(".json")
  );

  for (const file of extractedFiles) {
    const patch = JSON.parse(
      await fs.readFile(path.join(EXTRACTED_DIR, file), "utf8")
    ) as Partial<GraphData>;
    for (const n of patch.nodes ?? []) nodeMap.set(n.id, n);
    for (const e of patch.edges ?? []) edgeMap.set(e.id, e);
    for (const c of patch.chunks ?? []) chunkMap.set(c.id, c);
  }

  const merged: GraphData = GraphDataSchema.parse({
    ...base,
    nodes: Array.from(nodeMap.values()),
    edges: Array.from(edgeMap.values()),
    chunks: Array.from(chunkMap.values()),
  });

  const errors = validateGraphIntegrity(merged);
  if (errors.length > 0) {
    console.error("Graph validation failed:");
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  await fs.writeFile(GRAPH_PATH, JSON.stringify(merged, null, 2), "utf8");
  console.log(
    `Validated and saved data/graph.json (${merged.nodes.length} nodes, ${merged.edges.length} edges, ${merged.chunks.length} chunks).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
