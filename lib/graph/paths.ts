import type { GraphEdge, GraphNode } from "./types";

export interface PathResult {
  found: boolean;
  nodeIds: string[];
  edgeIds: string[];
}

/**
 * Finds the shortest path between two nodes in the visible graph using BFS.
 * Prefers direct character/relationship edges over generic `appears_in` hops
 * when multiple shortest paths exist by ordering adjacency lists.
 */
export function findShortestPath(
  fromId: string,
  toId: string,
  nodes: GraphNode[],
  edges: GraphEdge[]
): PathResult {
  const validIds = new Set(nodes.map((n) => n.id));
  if (!validIds.has(fromId) || !validIds.has(toId)) {
    return { found: false, nodeIds: [], edgeIds: [] };
  }
  if (fromId === toId) {
    return { found: true, nodeIds: [fromId], edgeIds: [] };
  }

  const adj = new Map<string, Array<{ neighbor: string; edge: GraphEdge }>>();
  for (const edge of edges) {
    if (!validIds.has(edge.source) || !validIds.has(edge.target)) continue;
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    if (!adj.has(edge.target)) adj.set(edge.target, []);
    adj.get(edge.source)!.push({ neighbor: edge.target, edge });
    adj.get(edge.target)!.push({ neighbor: edge.source, edge });
  }

  // Prefer meaningful relationship edges before `appears_in`
  for (const list of adj.values()) {
    list.sort((a, b) => {
      const aWeight = a.edge.type === "appears_in" ? 1 : 0;
      const bWeight = b.edge.type === "appears_in" ? 1 : 0;
      return aWeight - bWeight;
    });
  }

  const visited = new Set<string>([fromId]);
  const parent = new Map<string, { prev: string; edgeId: string }>();
  const queue: string[] = [fromId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = adj.get(current) ?? [];

    for (const { neighbor, edge } of neighbors) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      parent.set(neighbor, { prev: current, edgeId: edge.id });

      if (neighbor === toId) {
        const nodeIds: string[] = [];
        const edgeIds: string[] = [];
        let cursor: string | undefined = toId;
        while (cursor) {
          nodeIds.push(cursor);
          const step = parent.get(cursor);
          if (step) {
            edgeIds.push(step.edgeId);
            cursor = step.prev;
          } else {
            cursor = undefined;
          }
        }
        nodeIds.reverse();
        edgeIds.reverse();
        return { found: true, nodeIds, edgeIds };
      }

      queue.push(neighbor);
    }
  }

  return { found: false, nodeIds: [], edgeIds: [] };
}

/**
 * Returns direct neighbor node IDs and connecting edge IDs for a given node.
 */
export function getDirectNeighbors(
  nodeId: string,
  edges: GraphEdge[]
): { neighborIds: Set<string>; edgeIds: Set<string> } {
  const neighborIds = new Set<string>([nodeId]);
  const edgeIds = new Set<string>();

  for (const edge of edges) {
    if (edge.source === nodeId) {
      neighborIds.add(edge.target);
      edgeIds.add(edge.id);
    } else if (edge.target === nodeId) {
      neighborIds.add(edge.source);
      edgeIds.add(edge.id);
    }
  }

  return { neighborIds, edgeIds };
}

/**
 * Collects all nodes and edges directly tied to a specific film (cast, events,
 * artifacts, teams, locations linked to the film).
 */
export function getFilmSubgraph(
  filmId: string,
  nodes: GraphNode[],
  edges: GraphEdge[]
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const { neighborIds } = getDirectNeighbors(filmId, edges);

  // Also include nodes whose firstAppearance is this film if connected
  const nodeSet = new Set<string>(neighborIds);
  for (const node of nodes) {
    if (node.id === filmId) nodeSet.add(node.id);
  }

  const subEdgeIds = new Set<string>();
  for (const edge of edges) {
    if (nodeSet.has(edge.source) && nodeSet.has(edge.target)) {
      subEdgeIds.add(edge.id);
    }
  }

  return { nodeIds: nodeSet, edgeIds: subEdgeIds };
}
