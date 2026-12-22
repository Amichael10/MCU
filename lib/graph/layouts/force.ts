import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import type { GraphEdge, GraphNode } from "../types";
import type { PositionMap } from "./timeline";

interface SimNode extends SimulationNodeDatum {
  id: string;
  type: GraphNode["type"];
  clusterKey: string;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  source: string | SimNode;
  target: string | SimNode;
}

const layoutCache = new Map<string, PositionMap>();

/**
 * Computes a deterministic force-directed layout clustered by firstAppearance film/team.
 * Results are cached by node+edge signature so switching views is instant.
 */
export function computeForceLayoutSync(
  nodes: GraphNode[],
  edges: GraphEdge[]
): PositionMap {
  const cacheKey = `${nodes.map((n) => n.id).join(",")}|${edges.length}`;
  const cached = layoutCache.get(cacheKey);
  if (cached) return cached;

  // Deterministic cluster centers arranged in a circle for films/phases
  const clusterKeys = Array.from(new Set(nodes.map((n) => n.firstAppearance)));
  const clusterCenters = new Map<string, { x: number; y: number }>();
  const clusterRadius = Math.max(360, clusterKeys.length * 110);

  clusterKeys.forEach((key, idx) => {
    const angle = (idx / Math.max(1, clusterKeys.length)) * Math.PI * 2 - Math.PI / 2;
    clusterCenters.set(key, {
      x: Math.cos(angle) * clusterRadius,
      y: Math.sin(angle) * clusterRadius,
    });
  });

  const simNodes: SimNode[] = nodes.map((n, idx) => {
    const center = clusterCenters.get(n.firstAppearance) ?? { x: 0, y: 0 };
    const jitterAngle = (idx * 2.39996) % (Math.PI * 2);
    const jitterR = 40 + (idx % 7) * 28;
    return {
      id: n.id,
      type: n.type,
      clusterKey: n.firstAppearance,
      x: center.x + Math.cos(jitterAngle) * jitterR,
      y: center.y + Math.sin(jitterAngle) * jitterR,
    };
  });

  const validIds = new Set(nodes.map((n) => n.id));
  const simLinks: SimLink[] = edges
    .filter((e) => validIds.has(e.source) && validIds.has(e.target))
    .map((e) => ({ source: e.source, target: e.target }));

  const sim = forceSimulation<SimNode>(simNodes)
    .force(
      "link",
      forceLink<SimNode, SimLink>(simLinks)
        .id((d) => d.id)
        .distance((link) => {
          const s = link.source as SimNode;
          const t = link.target as SimNode;
          return s.type === "film" || t.type === "film" ? 310 : 210;
        })
        .strength(0.28)
    )
    .force("charge", forceManyBody<SimNode>().strength(-780).distanceMax(1100))
    .force(
      "collide",
      forceCollide<SimNode>()
        .radius((d) => (d.type === "film" || d.type === "show" ? 195 : 120))
        .iterations(3)
    )
    .force(
      "clusterX",
      forceX<SimNode>((d) => clusterCenters.get(d.clusterKey)?.x ?? 0).strength(0.1)
    )
    .force(
      "clusterY",
      forceY<SimNode>((d) => clusterCenters.get(d.clusterKey)?.y ?? 0).strength(0.1)
    )
    .force("center", forceCenter(0, 0))
    .stop();

  const ticks = nodes.length > 120 ? 140 : 200;
  for (let i = 0; i < ticks; i += 1) {
    sim.tick();
  }

  const result: PositionMap = {};
  for (const n of simNodes) {
    result[n.id] = {
      x: Math.round(n.x ?? 0),
      y: Math.round(n.y ?? 0),
    };
  }

  layoutCache.set(cacheKey, result);
  return result;
}
