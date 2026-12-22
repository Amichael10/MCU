"use client";

import { create } from "zustand";
import {
  ALL_EDGE_TYPES,
  type EdgeType,
  type ViewMode,
} from "@/lib/graph/types";

export interface HighlightState {
  active: boolean;
  nodeIds: string[];
  edgeIds: string[];
  /** Ordered sequence for path highlights so nodes/edges stagger in sequence */
  sequenceOrder: Record<string, number>;
  reason?: string;
  updatedAt: number;
}

export type CameraCommand =
  | { type: "fitNodes"; nodeIds: string[]; nonce: number }
  | { type: "centerNode"; nodeId: string; zoom?: number; nonce: number }
  | { type: "fitAll"; nonce: number };

interface CanvasState {
  viewMode: ViewMode;
  phaseFilter: number | "all";
  activeFilmId: string;
  expandedFilmIds: string[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  enabledEdgeTypes: EdgeType[];
  highlight: HighlightState;
  cameraCommand: CameraCommand | null;
  searchOpen: boolean;
  chatOpen: boolean;
  chatOpenMobile: boolean;

  setViewMode: (mode: ViewMode) => void;
  setPhaseFilter: (phase: number | "all") => void;
  setActiveFilmId: (filmId: string) => void;
  toggleFilmTray: (filmId: string) => void;
  expandFilmTrays: (filmIds: string[]) => void;
  selectNode: (nodeId: string | null) => void;
  setHoveredNode: (nodeId: string | null) => void;
  toggleEdgeType: (type: EdgeType) => void;
  resetEdgeTypes: () => void;

  applyHighlight: (params: {
    nodeIds: string[];
    edgeIds?: string[];
    ordered?: boolean;
    reason?: string;
    flyTo?: boolean;
  }) => void;
  clearHighlight: () => void;

  flyToNode: (nodeId: string, zoom?: number) => void;
  flyToNodes: (nodeIds: string[]) => void;
  fitAll: () => void;
  clearCameraCommand: () => void;

  setSearchOpen: (open: boolean) => void;
  setChatOpen: (open: boolean) => void;
  setChatOpenMobile: (open: boolean) => void;
}

const EMPTY_HIGHLIGHT: HighlightState = {
  active: false,
  nodeIds: [],
  edgeIds: [],
  sequenceOrder: {},
  reason: undefined,
  updatedAt: 0,
};

export const useCanvasStore = create<CanvasState>((set) => ({
  viewMode: "timeline-release",
  phaseFilter: "all",
  activeFilmId: "film:the-avengers-2012",
  expandedFilmIds: [],
  selectedNodeId: null,
  hoveredNodeId: null,
  enabledEdgeTypes: [...ALL_EDGE_TYPES],
  highlight: EMPTY_HIGHLIGHT,
  cameraCommand: null,
  searchOpen: false,
  chatOpen: false,
  chatOpenMobile: false,

  setViewMode: (viewMode) =>
    set({
      viewMode,
      cameraCommand: { type: "fitAll", nonce: Date.now() },
    }),

  setPhaseFilter: (phaseFilter) =>
    set({
      phaseFilter,
      cameraCommand: { type: "fitAll", nonce: Date.now() },
    }),

  setActiveFilmId: (activeFilmId) =>
    set({
      activeFilmId,
      viewMode: "film",
      cameraCommand: { type: "fitAll", nonce: Date.now() },
    }),

  toggleFilmTray: (filmId) =>
    set((state) => {
      const exists = state.expandedFilmIds.includes(filmId);
      const next = exists
        ? state.expandedFilmIds.filter((id) => id !== filmId)
        : [...state.expandedFilmIds, filmId];
      return {
        expandedFilmIds: next,
        cameraCommand: !exists
          ? { type: "centerNode", nodeId: filmId, zoom: 0.78, nonce: Date.now() }
          : state.cameraCommand,
      };
    }),

  expandFilmTrays: (filmIds) =>
    set((state) => ({
      expandedFilmIds: Array.from(new Set([...state.expandedFilmIds, ...filmIds])),
    })),

  selectNode: (selectedNodeId) => set({ selectedNodeId }),
  setHoveredNode: (hoveredNodeId) => set({ hoveredNodeId }),

  toggleEdgeType: (type) =>
    set((state) => {
      const exists = state.enabledEdgeTypes.includes(type);
      const next = exists
        ? state.enabledEdgeTypes.filter((t) => t !== type)
        : [...state.enabledEdgeTypes, type];
      return { enabledEdgeTypes: next };
    }),

  resetEdgeTypes: () => set({ enabledEdgeTypes: [...ALL_EDGE_TYPES] }),

  applyHighlight: ({ nodeIds, edgeIds = [], ordered = false, reason, flyTo = true }) => {
    const uniqueNodes = Array.from(new Set(nodeIds));
    const uniqueEdges = Array.from(new Set(edgeIds));
    const sequenceOrder: Record<string, number> = {};
    if (ordered) {
      uniqueNodes.forEach((id, idx) => {
        sequenceOrder[id] = idx;
      });
    } else {
      uniqueNodes.forEach((id, idx) => {
        sequenceOrder[id] = Math.min(idx, 8);
      });
    }

    const now = Date.now();
    set({
      highlight: {
        active: uniqueNodes.length > 0,
        nodeIds: uniqueNodes,
        edgeIds: uniqueEdges,
        sequenceOrder,
        reason,
        updatedAt: now,
      },
      cameraCommand:
        flyTo && uniqueNodes.length > 0
          ? uniqueNodes.length === 1
            ? { type: "centerNode", nodeId: uniqueNodes[0]!, zoom: 1.2, nonce: now }
            : { type: "fitNodes", nodeIds: uniqueNodes, nonce: now }
          : null,
    });
  },

  clearHighlight: () => set({ highlight: EMPTY_HIGHLIGHT }),

  flyToNode: (nodeId, zoom = 1.25) =>
    set({
      selectedNodeId: nodeId,
      cameraCommand: { type: "centerNode", nodeId, zoom, nonce: Date.now() },
    }),

  flyToNodes: (nodeIds) => {
    if (nodeIds.length === 0) return;
    set({
      cameraCommand: { type: "fitNodes", nodeIds, nonce: Date.now() },
    });
  },

  fitAll: () => set({ cameraCommand: { type: "fitAll", nonce: Date.now() } }),
  clearCameraCommand: () => set({ cameraCommand: null }),

  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setChatOpenMobile: (chatOpenMobile) => set({ chatOpenMobile }),
}));
