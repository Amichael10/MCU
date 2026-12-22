import type { GraphEdge, GraphNode } from "../types";
import type { PositionMap } from "./timeline";
import { getFilmSubgraph } from "../paths";

/**
 * Isolates a single film at the center (0, 0) and arranges its cast, events,
 * artifacts, teams, and locations in concentric typed rings.
 */
export function computeFilmLayout(
  filmId: string,
  nodes: GraphNode[],
  edges: GraphEdge[]
): { positions: PositionMap; includedNodeIds: Set<string>; includedEdgeIds: Set<string> } {
  const { nodeIds, edgeIds } = getFilmSubgraph(filmId, nodes, edges);
  const positions: PositionMap = {};

  positions[filmId] = { x: 0, y: 0 };

  const innerRing: GraphNode[] = []; // characters & teams
  const outerRing: GraphNode[] = []; // events, artifacts, locations, other

  for (const node of nodes) {
    if (node.id === filmId || !nodeIds.has(node.id)) continue;
    if (node.type === "character" || node.type === "team") {
      innerRing.push(node);
    } else {
      outerRing.push(node);
    }
  }

  const innerRadius = Math.max(290, innerRing.length * 26);
  innerRing.forEach((node, idx) => {
    const angle = (idx / Math.max(1, innerRing.length)) * Math.PI * 2 - Math.PI / 2;
    positions[node.id] = {
      x: Math.cos(angle) * innerRadius,
      y: Math.sin(angle) * innerRadius,
    };
  });

  const outerRadius = innerRadius + 240;
  outerRing.forEach((node, idx) => {
    const angle =
      (idx / Math.max(1, outerRing.length)) * Math.PI * 2 - Math.PI / 2 + 0.25;
    positions[node.id] = {
      x: Math.cos(angle) * outerRadius,
      y: Math.sin(angle) * outerRadius,
    };
  });

  return {
    positions,
    includedNodeIds: nodeIds,
    includedEdgeIds: edgeIds,
  };
}
