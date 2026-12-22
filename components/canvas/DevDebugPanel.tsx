"use client";

import { useState } from "react";
import { Bug, X } from "lucide-react";
import { findShortestPath } from "@/lib/graph/paths";
import type { GraphEdge, GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { Button } from "@/components/ui/button";

interface DevDebugPanelProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function DevDebugPanel({ nodes, edges }: DevDebugPanelProps) {
  const [open, setOpen] = useState(false);
  const applyHighlight = useCanvasStore((s) => s.applyHighlight);
  const clearHighlight = useCanvasStore((s) => s.clearHighlight);
  const setActiveFilmId = useCanvasStore((s) => s.setActiveFilmId);
  const setViewMode = useCanvasStore((s) => s.setViewMode);

  const showHarness =
    process.env.NODE_ENV === "development" &&
    typeof window !== "undefined" &&
    window.location.search.includes("debug=1");

  if (!showHarness) return null;

  return (
    <div className="pointer-events-auto">
      {!open ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="h-7 gap-1 border-amber-500/40 bg-card/85 text-[11px] text-amber-300 backdrop-blur-md"
        >
          <Bug className="h-3 w-3" />
          Dev Harness
        </Button>
      ) : (
        <div className="w-60 rounded-xl border border-amber-500/40 bg-card/95 p-2.5 text-xs shadow-xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-amber-300">Canvas Debug</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => setOpen(false)}
              aria-label="Close debug panel"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div className="flex flex-col gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              className="h-7 justify-start text-[11px]"
              onClick={() => {
                const path = findShortestPath(
                  "char:tony-stark",
                  "char:nick-fury",
                  nodes,
                  edges
                );
                if (path.found) {
                  applyHighlight({
                    nodeIds: path.nodeIds,
                    edgeIds: path.edgeIds,
                    ordered: true,
                    reason: "Debug: Tony Stark ↔ Nick Fury path",
                  });
                }
              }}
            >
              Path: Tony ↔ Nick Fury
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 justify-start text-[11px]"
              onClick={() =>
                applyHighlight({
                  nodeIds: [
                    "char:tony-stark",
                    "char:steve-rogers",
                    "char:thor-odinson",
                    "char:bruce-banner",
                    "char:natasha-romanoff",
                    "char:clint-barton",
                  ].filter((id) => nodes.some((n) => n.id === id)),
                  reason: "Debug: Original Six Avengers",
                })
              }
            >
              Highlight Original 6
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 justify-start text-[11px]"
              onClick={() => setActiveFilmId("film:iron-man-2008")}
            >
              Film View: Iron Man
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 justify-start text-[11px]"
              onClick={() => setViewMode("timeline-chronology")}
            >
              Chronology View
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 justify-start text-[11px]"
              onClick={clearHighlight}
            >
              Clear Highlight
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
