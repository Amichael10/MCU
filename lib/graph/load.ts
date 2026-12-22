import fs from "node:fs";
import path from "node:path";
import rawGraph from "@/data/graph.json";
import { GraphDataSchema, type GraphData } from "./types";

let cachedGraph: GraphData | null = null;

/**
 * Loads and Zod-validates the local MCU graph seed.
 * In development, reads fresh from disk so catalog updates show immediately on refresh.
 */
export function loadLocalGraph(): GraphData {
  if (process.env.NODE_ENV === "production" && cachedGraph) return cachedGraph;

  if (process.env.NODE_ENV !== "production") {
    try {
      const diskPath = path.join(process.cwd(), "data", "graph.json");
      const diskJson = JSON.parse(fs.readFileSync(diskPath, "utf8"));
      return GraphDataSchema.parse(diskJson);
    } catch {
      // fall through to bundled import
    }
  }

  const parsed = GraphDataSchema.parse(rawGraph);
  cachedGraph = parsed;
  return parsed;
}

/**
 * Validates that a set of node IDs and edge IDs exist in the provided visible graph.
 */
export function sanitizeGraphIds(
  visibleNodeIds: Set<string>,
  visibleEdgeIds: Set<string>,
  nodeIds: string[],
  edgeIds?: string[]
): { nodeIds: string[]; edgeIds: string[] } {
  const safeNodeIds = Array.from(new Set(nodeIds.filter((id) => visibleNodeIds.has(id))));
  const safeEdgeIds = edgeIds
    ? Array.from(new Set(edgeIds.filter((id) => visibleEdgeIds.has(id))))
    : [];
  return { nodeIds: safeNodeIds, edgeIds: safeEdgeIds };
}
