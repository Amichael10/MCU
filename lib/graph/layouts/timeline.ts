import type { GraphEdge, GraphNode, MediaRelease } from "../types";

export interface NodePosition {
  x: number;
  y: number;
}

export type PositionMap = Record<string, NodePosition>;

export interface JourneyLayoutResult {
  positions: PositionMap;
  visibleNodeIds: Set<string>;
  spineEdges: Array<{
    id: string;
    source: string;
    target: string;
    label: string;
  }>;
  trayCountByFilm: Record<string, number>;
  trayBounds: Array<{
    filmId: string;
    title: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

export const STRAIGHT_LINE_STEP_X = 310;

/**
 * Places ALL visible MCU films & shows on ONE straight horizontal line (y = 0)
 * so scrolling left/right with a mouse wheel, trackpad, or the Chapter Dial
 * glides smoothly across every chapter with synchronized mechanical clicks.
 */
export function computeJourneyLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  releases: MediaRelease[],
  mode: "release" | "chronology",
  expandedFilmIds: string[],
  highlightedNodeIds: string[]
): JourneyLayoutResult {
  const positions: PositionMap = {};
  const visibleNodeIds = new Set<string>();
  const releaseMap = new Map(releases.map((r) => [r.id, r]));
  const expandedSet = new Set(expandedFilmIds);
  const highlightedSet = new Set(highlightedNodeIds);

  const films = nodes
    .filter((n) => n.type === "film" || n.type === "show")
    .sort((a, b) => {
      if (mode === "chronology") {
        const aKey = a.inUniverseDate?.sortKey ?? a.releaseOrder ?? 9999;
        const bKey = b.inUniverseDate?.sortKey ?? b.releaseOrder ?? 9999;
        return aKey - bKey;
      }
      return (a.releaseOrder ?? 999) - (b.releaseOrder ?? 999);
    });

  const filmIdSet = new Set(films.map((f) => f.id));
  const connectedFilm = new Map<string, string>();
  for (const edge of edges) {
    if (filmIdSet.has(edge.target) && !connectedFilm.has(edge.source)) {
      connectedFilm.set(edge.source, edge.target);
    } else if (filmIdSet.has(edge.source) && !connectedFilm.has(edge.target)) {
      connectedFilm.set(edge.target, edge.source);
    }
  }

  const buckets = new Map<string, GraphNode[]>();
  for (const f of films) buckets.set(f.id, []);

  for (const node of nodes) {
    if (node.type === "film" || node.type === "show") continue;
    let anchor = filmIdSet.has(node.firstAppearance)
      ? node.firstAppearance
      : connectedFilm.get(node.id);

    if (mode === "chronology" && node.inUniverseDate && films.length > 0) {
      let bestFilm = films[0]!;
      let bestDiff = Infinity;
      for (const f of films) {
        const fKey = f.inUniverseDate?.sortKey ?? releaseMap.get(f.id)?.year ?? 2010;
        const diff = Math.abs(node.inUniverseDate.sortKey - fKey);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestFilm = f;
        }
      }
      anchor = bestFilm.id;
    }

    if (anchor && buckets.has(anchor)) {
      buckets.get(anchor)!.push(node);
      if (highlightedSet.has(node.id)) {
        expandedSet.add(anchor);
      }
    }
  }

  const spineEdges: JourneyLayoutResult["spineEdges"] = [];
  const trayCountByFilm: Record<string, number> = {};
  const trayBounds: JourneyLayoutResult["trayBounds"] = [];

  const typeRank: Record<GraphNode["type"], number> = {
    character: 0,
    event: 1,
    artifact: 2,
    team: 3,
    location: 4,
    film: 5,
    show: 6,
  };

  films.forEach((film, index) => {
    const x = index * STRAIGHT_LINE_STEP_X;
    const y = 0;

    positions[film.id] = { x, y };
    visibleNodeIds.add(film.id);

    const items = (buckets.get(film.id) ?? []).sort(
      (a, b) => typeRank[a.type] - typeRank[b.type]
    );
    trayCountByFilm[film.id] = items.length;

    if (index > 0) {
      const prev = films[index - 1]!;
      spineEdges.push({
        id: `spine:${prev.id}->${film.id}`,
        source: prev.id,
        target: film.id,
        label:
          film.inUniverseDate?.display ??
          `${releaseMap.get(film.id)?.year ?? ""}`,
      });
    }

    if (expandedSet.has(film.id) && items.length > 0) {
      const displayItems = items.slice(0, 9);
      const trayCols = Math.min(3, Math.max(2, Math.ceil(displayItems.length / 3)));
      const trayRows = Math.ceil(displayItems.length / trayCols);
      const cellW = 208;
      const cellH = 82;
      const trayWidth = trayCols * cellW + 36;
      const trayHeight = trayRows * cellH + 64;
      const trayStartX = x + 112 - trayWidth / 2;
      const trayStartY = 460;

      trayBounds.push({
        filmId: film.id,
        title: `${film.label} · Cast & Lore`,
        x: trayStartX,
        y: trayStartY - 42,
        width: trayWidth,
        height: trayHeight,
      });

      displayItems.forEach((item, idx) => {
        const tc = idx % trayCols;
        const tr = Math.floor(idx / trayCols);
        positions[item.id] = {
          x: trayStartX + 18 + tc * cellW,
          y: trayStartY + tr * cellH,
        };
        visibleNodeIds.add(item.id);
      });
    }
  });

  return {
    positions,
    visibleNodeIds,
    spineEdges,
    trayCountByFilm,
    trayBounds,
  };
}

export function computeTimelineLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  releases: MediaRelease[],
  mode: "release" | "chronology"
): PositionMap {
  return computeJourneyLayout(nodes, edges, releases, mode, [], []).positions;
}
