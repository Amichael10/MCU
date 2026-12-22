import { tool } from "ai";
import { z } from "zod";
import type { FilteredGraph } from "@/lib/graph/filter-by-spoiler";
import { sanitizeGraphIds } from "@/lib/graph/load";
import { findShortestPath, getFilmSubgraph } from "@/lib/graph/paths";

export function createCanvasTools(filtered: FilteredGraph) {
  const visibleNodeIds = new Set(filtered.nodes.map((n) => n.id));
  const visibleEdgeIds = new Set(filtered.edges.map((e) => e.id));

  return {
    highlight_nodes: tool({
      description:
        "Highlight specific nodes (and optional edges) on the MCU canvas, dim everything else, and fly the camera to them. Only use IDs present in the visible context.",
      inputSchema: z.object({
        nodeIds: z
          .array(z.string().min(1))
          .min(1)
          .max(25)
          .describe("Exact node IDs from the provided context to highlight"),
        edgeIds: z
          .array(z.string().min(1))
          .max(40)
          .optional()
          .describe("Optional exact edge IDs to highlight"),
        reason: z
          .string()
          .min(1)
          .max(160)
          .describe("Short explanation of why these nodes are highlighted"),
      }),
      execute: async ({ nodeIds, edgeIds, reason }) => {
        const sanitized = sanitizeGraphIds(
          visibleNodeIds,
          visibleEdgeIds,
          nodeIds,
          edgeIds
        );

        // Automatically include connecting edges between highlighted nodes if none were specified
        let resolvedEdgeIds = sanitized.edgeIds;
        if (resolvedEdgeIds.length === 0 && sanitized.nodeIds.length > 1) {
          const highlightedSet = new Set(sanitized.nodeIds);
          resolvedEdgeIds = filtered.edges
            .filter(
              (e) => highlightedSet.has(e.source) && highlightedSet.has(e.target)
            )
            .map((e) => e.id);
        }

        return {
          action: "highlight_nodes" as const,
          nodeIds: sanitized.nodeIds,
          edgeIds: resolvedEdgeIds,
          droppedCount: nodeIds.length - sanitized.nodeIds.length,
          reason,
        };
      },
    }),

    focus_path: tool({
      description:
        "Find and highlight the shortest meaningful connection path between two MCU entities in sequence, and fly the camera to frame the path.",
      inputSchema: z.object({
        fromId: z.string().min(1).describe("Starting node ID"),
        toId: z.string().min(1).describe("Target node ID"),
      }),
      execute: async ({ fromId, toId }) => {
        if (!visibleNodeIds.has(fromId) || !visibleNodeIds.has(toId)) {
          return {
            action: "focus_path" as const,
            found: false,
            nodeIds: [] as string[],
            edgeIds: [] as string[],
            reason: "One or both nodes are not available under current spoiler settings.",
          };
        }

        const path = findShortestPath(
          fromId,
          toId,
          filtered.nodes,
          filtered.edges
        );

        const fromLabel = filtered.nodeMap.get(fromId)?.label ?? fromId;
        const toLabel = filtered.nodeMap.get(toId)?.label ?? toId;

        return {
          action: "focus_path" as const,
          found: path.found,
          nodeIds: path.nodeIds,
          edgeIds: path.edgeIds,
          reason: path.found
            ? `Connection path from ${fromLabel} to ${toLabel}`
            : `No direct path found between ${fromLabel} and ${toLabel}`,
        };
      },
    }),

    show_film: tool({
      description:
        "Switch the canvas into Film view to isolate a specific MCU film and its cast, events, artifacts, teams, and locations.",
      inputSchema: z.object({
        filmId: z
          .string()
          .min(1)
          .describe("Exact film node ID, e.g. film:iron-man-2008"),
      }),
      execute: async ({ filmId }) => {
        const node = filtered.nodeMap.get(filmId);
        if (!node || (node.type !== "film" && node.type !== "show")) {
          return {
            action: "show_film" as const,
            valid: false,
            filmId: null,
            nodeCount: 0,
            reason: "Film is not available under current spoiler settings.",
          };
        }
        const sub = getFilmSubgraph(filmId, filtered.nodes, filtered.edges);
        return {
          action: "show_film" as const,
          valid: true,
          filmId,
          filmTitle: node.label,
          nodeCount: sub.nodeIds.size,
          reason: `Focused canvas on ${node.label}`,
        };
      },
    }),

    show_timeline: tool({
      description:
        "Switch the canvas to a timeline layout, either by theatrical release order or in-universe chronological order.",
      inputSchema: z.object({
        mode: z.enum(["release", "chronology"]),
        range: z
          .object({
            startYear: z.number().optional(),
            endYear: z.number().optional(),
          })
          .optional(),
      }),
      execute: async ({ mode, range }) => {
        const viewMode =
          mode === "chronology" ? "timeline-chronology" : "timeline-release";
        return {
          action: "show_timeline" as const,
          viewMode,
          range: range ?? null,
          reason:
            mode === "chronology"
              ? "Switched canvas to In-Universe Chronology timeline"
              : "Switched canvas to Release Order timeline",
        };
      },
    }),

    clear_highlight: tool({
      description:
        "Clear any active node/edge highlight and restore the full visible canvas.",
      inputSchema: z.object({}),
      execute: async () => ({
        action: "clear_highlight" as const,
        reason: "Cleared canvas highlights",
      }),
    }),
  };
}
