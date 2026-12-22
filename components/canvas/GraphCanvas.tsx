"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MarkerType,
  PanOnScrollMode,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type OnMove,
  type Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Film, Sparkles, X } from "lucide-react";
import { playDialTick } from "@/lib/audio/dial-sound";
import { computeFilmLayout } from "@/lib/graph/layouts/film";
import { computeForceLayoutSync } from "@/lib/graph/layouts/force";
import {
  computeJourneyLayout,
  STRAIGHT_LINE_STEP_X,
  type PositionMap,
} from "@/lib/graph/layouts/timeline";
import { getDirectNeighbors } from "@/lib/graph/paths";
import type { GraphEdge, GraphNode, MediaRelease } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { Button } from "@/components/ui/button";
import { ChapterDial } from "./ChapterDial";
import { DevDebugPanel } from "./DevDebugPanel";
import { EdgeFilterPopover } from "./EdgeFilterPopover";
import { RelationEdge, type RelationFlowEdge } from "./edges/RelationEdge";
import { MinimapWrapper } from "./MinimapWrapper";
import { EntityNode, type EntityFlowNode } from "./nodes/EntityNode";
import {
  TrayContainerNode,
  type TrayContainerFlowNode,
} from "./nodes/TrayContainerNode";
import { WebGLCosmicBackdrop } from "./WebGLCosmicBackdrop";

type CanvasFlowNode = EntityFlowNode | TrayContainerFlowNode;

const nodeTypes = { entity: EntityNode, tray: TrayContainerNode };
const edgeTypes = { relation: RelationEdge };

interface GraphCanvasInnerProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  releases: MediaRelease[];
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function GraphCanvasInner({ nodes, edges, releases }: GraphCanvasInnerProps) {
  const reactFlow = useReactFlow<CanvasFlowNode, RelationFlowEdge>();

  const viewMode = useCanvasStore((s) => s.viewMode);
  const phaseFilter = useCanvasStore((s) => s.phaseFilter);
  const activeFilmId = useCanvasStore((s) => s.activeFilmId);
  const setActiveFilmId = useCanvasStore((s) => s.setActiveFilmId);
  const expandedFilmIds = useCanvasStore((s) => s.expandedFilmIds);
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const hoveredNodeId = useCanvasStore((s) => s.hoveredNodeId);
  const setHoveredNode = useCanvasStore((s) => s.setHoveredNode);
  const enabledEdgeTypes = useCanvasStore((s) => s.enabledEdgeTypes);
  const highlight = useCanvasStore((s) => s.highlight);
  const clearHighlight = useCanvasStore((s) => s.clearHighlight);
  const cameraCommand = useCanvasStore((s) => s.cameraCommand);
  const clearCameraCommand = useCanvasStore((s) => s.clearCameraCommand);

  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 0.84 });
  const [dialIndex, setDialIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [forcePositions, setForcePositions] = useState<PositionMap>({});
  const [displayPositions, setDisplayPositions] = useState<PositionMap>({});
  const displayPositionsRef = useRef<PositionMap>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollIndexRef = useRef(0);
  const dialDrivingRef = useRef(false);

  useEffect(() => {
    displayPositionsRef.current = displayPositions;
  }, [displayPositions]);

  // Web Worker for d3-force layout (Network view)
  const workerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);

  useEffect(() => {
    if (nodes.length === 0 || viewMode !== "graph") {
      return;
    }

    const reqId = ++workerReqIdRef.current;

    if (typeof Worker !== "undefined") {
      try {
        if (!workerRef.current) {
          workerRef.current = new Worker(
            new URL("@/lib/graph/layouts/force.worker.ts", import.meta.url)
          );
        }
        const worker = workerRef.current;
        const onMessage = (
          e: MessageEvent<{ requestId: number; positions: PositionMap }>
        ) => {
          if (e.data.requestId === reqId) {
            setForcePositions(e.data.positions);
          }
        };
        worker.addEventListener("message", onMessage);
        worker.postMessage({ requestId: reqId, nodes, edges });
        return () => worker.removeEventListener("message", onMessage);
      } catch {
        const computed = computeForceLayoutSync(nodes, edges);
        const id = requestAnimationFrame(() => setForcePositions(computed));
        return () => cancelAnimationFrame(id);
      }
    } else {
      const computed = computeForceLayoutSync(nodes, edges);
      const id = requestAnimationFrame(() => setForcePositions(computed));
      return () => cancelAnimationFrame(id);
    }
  }, [nodes, edges, viewMode]);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const phaseFilteredNodes = useMemo(() => {
    if (phaseFilter === "all") return nodes;
    return nodes.filter((n) =>
      phaseFilter === 4 ? n.phase >= 4 : n.phase === phaseFilter
    );
  }, [nodes, phaseFilter]);

  const phaseFilteredEdges = useMemo(() => {
    if (phaseFilter === "all") return edges;
    const valid = new Set(phaseFilteredNodes.map((n) => n.id));
    return edges.filter((e) => valid.has(e.source) && valid.has(e.target));
  }, [edges, phaseFilter, phaseFilteredNodes]);

  const visibleFilms = useMemo(
    () =>
      phaseFilteredNodes
        .filter((n) => n.type === "film" || n.type === "show")
        .sort((a, b) => (a.releaseOrder ?? 999) - (b.releaseOrder ?? 999)),
    [phaseFilteredNodes]
  );

  const effectiveFilmId = useMemo(() => {
    if (visibleFilms.some((f) => f.id === activeFilmId)) return activeFilmId;
    return visibleFilms[visibleFilms.length - 1]?.id ?? activeFilmId;
  }, [visibleFilms, activeFilmId]);

  const isJourneyMode =
    viewMode === "timeline-release" || viewMode === "timeline-chronology";

  const {
    targetPositions,
    viewNodes,
    viewEdges,
    trayBounds,
    trayCountByFilm,
    spineEdges,
  } = useMemo(() => {
    const enabledSet = new Set(enabledEdgeTypes);
    const filteredByTypeEdges = phaseFilteredEdges.filter((e) =>
      enabledSet.has(e.type)
    );

    if (isJourneyMode) {
      const journey = computeJourneyLayout(
        phaseFilteredNodes,
        filteredByTypeEdges,
        releases,
        viewMode === "timeline-chronology" ? "chronology" : "release",
        expandedFilmIds,
        highlight.nodeIds
      );
      const visible = phaseFilteredNodes.filter((n) =>
        journey.visibleNodeIds.has(n.id)
      );
      const trayRelationEdges = filteredByTypeEdges.filter(
        (e) =>
          journey.visibleNodeIds.has(e.source) &&
          journey.visibleNodeIds.has(e.target) &&
          e.type !== "appears_in"
      );

      return {
        targetPositions: journey.positions,
        viewNodes: visible,
        viewEdges: trayRelationEdges,
        trayBounds: journey.trayBounds,
        trayCountByFilm: journey.trayCountByFilm,
        spineEdges: journey.spineEdges,
      };
    }

    if (viewMode === "film" && effectiveFilmId) {
      const filmLayout = computeFilmLayout(
        effectiveFilmId,
        nodes,
        edges.filter((e) => enabledSet.has(e.type))
      );
      return {
        targetPositions: filmLayout.positions,
        viewNodes: nodes.filter((n) => filmLayout.includedNodeIds.has(n.id)),
        viewEdges: edges.filter(
          (e) => enabledSet.has(e.type) && filmLayout.includedEdgeIds.has(e.id)
        ),
        trayBounds: [],
        trayCountByFilm: {} as Record<string, number>,
        spineEdges: [],
      };
    }

    const basePos =
      Object.keys(forcePositions).length > 0
        ? forcePositions
        : computeForceLayoutSync(phaseFilteredNodes, phaseFilteredEdges);

    return {
      targetPositions: basePos,
      viewNodes: phaseFilteredNodes,
      viewEdges: filteredByTypeEdges,
      trayBounds: [],
      trayCountByFilm: {} as Record<string, number>,
      spineEdges: [],
    };
  }, [
    isJourneyMode,
    viewMode,
    effectiveFilmId,
    nodes,
    edges,
    phaseFilteredNodes,
    phaseFilteredEdges,
    enabledEdgeTypes,
    releases,
    expandedFilmIds,
    highlight.nodeIds,
    forcePositions,
  ]);

  // Smooth spring-like position interpolation when switching views or expanding squads
  useEffect(() => {
    const current = displayPositionsRef.current;
    const hasExisting = Object.keys(current).length > 0;

    if (!hasExisting || prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setDisplayPositions(targetPositions));
      return () => cancelAnimationFrame(id);
    }

    const startPositions: PositionMap = {};
    for (const [id, target] of Object.entries(targetPositions)) {
      startPositions[id] = current[id] ?? target;
    }

    const duration = 500;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      const t = 1 - Math.pow(1 - rawT, 3);

      const interpolated: PositionMap = {};
      for (const [id, target] of Object.entries(targetPositions)) {
        const from = startPositions[id] ?? target;
        interpolated[id] = {
          x: from.x + (target.x - from.x) * t,
          y: from.y + (target.y - from.y) * t,
        };
      }
      setDisplayPositions(interpolated);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetPositions]);

  // Initial straight-line camera framing: center cleanly on the first poster row at ~84% zoom
  const hasFramedRef = useRef(false);
  useEffect(() => {
    if (hasFramedRef.current || !isJourneyMode || visibleFilms.length === 0) return;
    const firstBatch = visibleFilms.slice(0, 4).map((f) => f.id);
    const allReady = firstBatch.every((id) => Boolean(targetPositions[id]));
    if (!allReady) return;
    hasFramedRef.current = true;
    const id = requestAnimationFrame(() => {
      reactFlow.setCenter(112 + STRAIGHT_LINE_STEP_X * 1.3, 210, {
        zoom: 0.84,
        duration: 0,
      });
    });
    return () => cancelAnimationFrame(id);
  }, [isJourneyMode, visibleFilms, targetPositions, reactFlow]);

  // Execute camera flight commands
  useEffect(() => {
    if (!cameraCommand) return;
    const duration = prefersReducedMotion() ? 0 : 720;

    if (cameraCommand.type === "fitAll") {
      if (isJourneyMode && visibleFilms.length > 12) {
        const firstTwoRows = visibleFilms.slice(0, 12).map((f) => ({ id: f.id }));
        reactFlow.fitView({ nodes: firstTwoRows, padding: 0.14, maxZoom: 0.78, duration });
      } else {
        reactFlow.fitView({ padding: 0.16, maxZoom: 0.88, duration });
      }
    } else if (cameraCommand.type === "centerNode") {
      const pos = targetPositions[cameraCommand.nodeId];
      if (pos) {
        reactFlow.setCenter(pos.x + 112, pos.y + 220, {
          zoom: cameraCommand.zoom ?? 0.85,
          duration,
        });
      }
    } else if (cameraCommand.type === "fitNodes") {
      const validIds = cameraCommand.nodeIds.filter((id) =>
        Boolean(targetPositions[id])
      );
      if (validIds.length > 0) {
        reactFlow.fitView({
          nodes: validIds.map((id) => ({ id })),
          padding: 0.28,
          maxZoom: 1.2,
          duration,
        });
      }
    }

    clearCameraCommand();
  }, [cameraCommand, targetPositions, reactFlow, clearCameraCommand, isJourneyMode, visibleFilms]);

  const lod: "low" | "mid" | "high" =
    viewMode === "graph" && viewport.zoom < 0.42
      ? "low"
      : viewport.zoom < 0.95
        ? "mid"
        : "high";

  const { activeNodeSet, activeEdgeSet, hasDimming } = useMemo(() => {
    if (highlight.active && highlight.nodeIds.length > 0) {
      return {
        activeNodeSet: new Set(highlight.nodeIds),
        activeEdgeSet: new Set(highlight.edgeIds),
        hasDimming: true,
      };
    }
    if (hoveredNodeId && viewMode === "graph") {
      const { neighborIds, edgeIds } = getDirectNeighbors(
        hoveredNodeId,
        viewEdges
      );
      return {
        activeNodeSet: neighborIds,
        activeEdgeSet: edgeIds,
        hasDimming: true,
      };
    }
    return {
      activeNodeSet: new Set<string>(),
      activeEdgeSet: new Set<string>(),
      hasDimming: false,
    };
  }, [highlight, hoveredNodeId, viewEdges, viewMode]);

  const expandedSet = useMemo(() => new Set(expandedFilmIds), [expandedFilmIds]);

  const rfNodes: CanvasFlowNode[] = useMemo(() => {
    const trays: TrayContainerFlowNode[] = trayBounds.map((tb) => ({
      id: `tray:${tb.filmId}`,
      type: "tray",
      position: { x: tb.x, y: tb.y },
      selectable: false,
      draggable: false,
      zIndex: -1,
      data: {
        filmId: tb.filmId,
        title: tb.title,
        width: tb.width,
        height: tb.height,
      },
    }));

    const entities: EntityFlowNode[] = viewNodes.map((entity) => {
      const pos =
        displayPositions[entity.id] ?? targetPositions[entity.id] ?? { x: 0, y: 0 };
      const isHighlighted = activeNodeSet.has(entity.id);
      const isDimmed = hasDimming && !isHighlighted;
      return {
        id: entity.id,
        type: "entity",
        position: pos,
        zIndex: isHighlighted ? 10 : 1,
        data: {
          entity,
          lod,
          isHighlighted,
          isDimmed,
          isSelected: selectedNodeId === entity.id,
          sequenceIndex: highlight.sequenceOrder[entity.id] ?? 0,
          trayCount: trayCountByFilm[entity.id] ?? 0,
          trayExpanded: expandedSet.has(entity.id),
          showTrayPill: isJourneyMode,
        },
      };
    });

    return [...trays, ...entities];
  }, [
    trayBounds,
    viewNodes,
    displayPositions,
    targetPositions,
    activeNodeSet,
    hasDimming,
    lod,
    selectedNodeId,
    highlight.sequenceOrder,
    trayCountByFilm,
    expandedSet,
    isJourneyMode,
  ]);

  const rfEdges: RelationFlowEdge[] = useMemo(() => {
    const spine: RelationFlowEdge[] = spineEdges.map((se) => ({
      id: se.id,
      source: se.source,
      target: se.target,
      type: "relation",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 13,
        height: 13,
        color: "#64748b",
      },
      data: {
        relationType: "appears_in",
        label: se.label,
        isHighlighted: false,
        isDimmed: hasDimming,
        variant: "spine",
      },
    }));

    const trayConnectors: RelationFlowEdge[] = trayBounds.map((tb) => ({
      id: `tray-link:${tb.filmId}`,
      source: tb.filmId,
      sourceHandle: "bottom",
      target: `tray:${tb.filmId}`,
      type: "relation",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 12,
        height: 12,
        color: "#b45309",
      },
      data: {
        relationType: "appears_in",
        isHighlighted: false,
        isDimmed: hasDimming,
        variant: "tray",
      },
    }));

    const relationEdges: RelationFlowEdge[] = viewEdges
      .filter((e) => {
        if (!isJourneyMode) return true;
        return (
          activeEdgeSet.has(e.id) ||
          (highlight.active &&
            activeNodeSet.has(e.source) &&
            activeNodeSet.has(e.target))
        );
      })
      .map((edge) => {
        const isHighlighted =
          activeEdgeSet.has(edge.id) ||
          (highlight.active &&
            activeNodeSet.has(edge.source) &&
            activeNodeSet.has(edge.target));
        const isDimmed = hasDimming && !isHighlighted;
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: "relation",
          markerEnd: isHighlighted
            ? {
                type: MarkerType.ArrowClosed,
                width: 14,
                height: 14,
                color: "#38bdf8",
              }
            : undefined,
          data: {
            relationType: edge.type,
            label: edge.label,
            isHighlighted,
            isDimmed,
            variant: "default",
          },
        };
      });

    return [...spine, ...trayConnectors, ...relationEdges];
  }, [
    spineEdges,
    trayBounds,
    viewEdges,
    isJourneyMode,
    activeEdgeSet,
    activeNodeSet,
    hasDimming,
    highlight.active,
  ]);

  const handleMove: OnMove = useCallback(
    (_evt, vp) => {
      setViewport(vp);
      if (!isJourneyMode || visibleFilms.length === 0 || dialDrivingRef.current) {
        return;
      }
      const width = containerRef.current?.clientWidth ?? window.innerWidth;
      const centerWorldX = (width / 2 - vp.x) / Math.max(0.15, vp.zoom);
      const nearest = Math.max(
        0,
        Math.min(
          visibleFilms.length - 1,
          Math.round((centerWorldX - 112) / STRAIGHT_LINE_STEP_X)
        )
      );
      if (nearest !== lastScrollIndexRef.current) {
        const prevFilm = visibleFilms[lastScrollIndexRef.current];
        const nextFilm = visibleFilms[nearest];
        const crossedPhase = Boolean(
          prevFilm && nextFilm && prevFilm.phase !== nextFilm.phase
        );
        lastScrollIndexRef.current = nearest;
        setDialIndex(nearest);
        if (soundEnabled) {
          playDialTick(crossedPhase);
        }
      }
    },
    [isJourneyMode, visibleFilms, soundEnabled]
  );

  const handleDialSelect = useCallback(
    (index: number) => {
      lastScrollIndexRef.current = index;
      setDialIndex(index);
      const targetFilm = visibleFilms[index];
      if (!targetFilm) return;
      const pos = targetPositions[targetFilm.id];
      if (!pos) return;
      const duration = prefersReducedMotion() ? 0 : 280;
      dialDrivingRef.current = true;
      reactFlow.setCenter(pos.x + 112, pos.y + 205, {
        zoom: Math.max(0.76, Math.min(1.05, viewport.zoom)),
        duration,
      });
      window.setTimeout(() => {
        dialDrivingRef.current = false;
      }, duration + 40);
    },
    [visibleFilms, targetPositions, reactFlow, viewport.zoom]
  );

  const journeyTranslateExtent = useMemo<
    [[number, number], [number, number]] | undefined
  >(() => {
    if (!isJourneyMode || visibleFilms.length === 0) return undefined;
    const lastX = (visibleFilms.length - 1) * STRAIGHT_LINE_STEP_X + 224;
    const hasTray = expandedFilmIds.length > 0;
    return [
      [-340, -180],
      [lastX + 340, hasTray ? 960 : 580],
    ];
  }, [isJourneyMode, visibleFilms.length, expandedFilmIds.length]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-white"
    >
      {/* Pure Paper White WebGL Backdrop */}
      <WebGLCosmicBackdrop
        viewport={viewport}
        pulseTimestamp={highlight.updatedAt}
        highlightActive={highlight.active}
      />

      {/* Contextual Controls (only when in Network or Film view — zero clutter on Journey!) */}
      {(viewMode === "graph" || viewMode === "film") && (
        <div className="pointer-events-none absolute left-5 top-4 z-20 flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {viewMode === "graph" && <EdgeFilterPopover />}
            {viewMode === "film" && visibleFilms.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-[#e6e6e6] bg-white px-3 py-1.5 text-xs text-[#141414] shadow-xs">
                <Film className="h-3.5 w-3.5 text-[#6f6e69]" />
                <select
                  aria-label="Select film"
                  value={effectiveFilmId}
                  onChange={(e) => setActiveFilmId(e.target.value)}
                  className="bg-transparent font-medium text-[#141414] focus:outline-none"
                >
                  {visibleFilms.map((f) => (
                    <option key={f.id} value={f.id} className="bg-white text-[#141414]">
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <DevDebugPanel nodes={nodes} edges={edges} />
          </div>
        </div>
      )}

      {/* Active AI Highlight Banner */}
      {highlight.active && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2">
          <div className="t-blur-enter pointer-events-auto flex items-center gap-2 rounded-full border border-[#e6e6e6] bg-white/95 px-4 py-1.5 text-xs text-[#141414] shadow-md backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#141414]" />
            <span className="max-w-[340px] truncate font-medium">
              {highlight.reason ||
                `Highlighting ${highlight.nodeIds.length} nodes`}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 rounded-full text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
              onClick={clearHighlight}
              aria-label="Clear highlight"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onlyRenderVisibleElements={rfNodes.length > 220}
        panOnScroll={isJourneyMode}
        panOnScrollMode={PanOnScrollMode.Horizontal}
        zoomOnScroll={!isJourneyMode}
        translateExtent={journeyTranslateExtent}
        minZoom={0.22}
        maxZoom={2.0}
        onMove={handleMove}
        onNodeClick={(_evt, node) => {
          if (node.type === "entity") selectNode(node.id);
        }}
        onNodeMouseEnter={(_evt, node) => {
          if (node.type === "entity") setHoveredNode(node.id);
        }}
        onNodeMouseLeave={() => setHoveredNode(null)}
        onPaneClick={() => {
          selectNode(null);
          if (highlight.active) clearHighlight();
        }}
        proOptions={{ hideAttribution: true }}
        className="!bg-transparent"
      >
        <MinimapWrapper zoom={viewport.zoom} />
      </ReactFlow>

      {/* Precision Tactile Chapter Dial synced bidirectionally with mouse/trackpad scroll */}
      {isJourneyMode && visibleFilms.length > 1 && (
        <ChapterDial
          films={visibleFilms}
          activeIndex={Math.min(dialIndex, visibleFilms.length - 1)}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onSelectIndex={handleDialSelect}
          onOpenFilm={(filmId) => selectNode(filmId)}
        />
      )}
    </div>
  );
}

export function GraphCanvas(props: GraphCanvasInnerProps) {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
