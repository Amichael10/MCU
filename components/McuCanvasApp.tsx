"use client";

import { useEffect, useMemo } from "react";
import { Search } from "lucide-react";
import { filterGraphBySpoiler } from "@/lib/graph/filter-by-spoiler";
import type { GraphData, ViewMode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { useSpoilerStore } from "@/lib/store/spoiler-store";
import { AboutDialog } from "@/components/AboutDialog";
import { MarvelAtlasLogo } from "@/components/MarvelAtlasLogo";
import { CommandSearch } from "@/components/canvas/CommandSearch";
import { GraphCanvas } from "@/components/canvas/GraphCanvas";
import { NodeDetailSheet } from "@/components/canvas/NodeDetailSheet";
import { ChatPanel } from "@/components/chat/ChatPanel";
import {
  GlassTabs,
  type GlassTabOption,
} from "@/components/liquid-glass";
import { SpoilerToggle } from "@/components/spoiler/SpoilerToggle";
import { WatchedDialog } from "@/components/spoiler/WatchedDialog";
import { Kbd } from "@/components/ui/kbd";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface McuCanvasAppProps {
  graphData: GraphData;
}

const VIEW_OPTIONS: readonly GlassTabOption<ViewMode>[] = [
  { value: "timeline-release", label: "Journey" },
  { value: "timeline-chronology", label: "Chronology" },
  { value: "graph", label: "Network" },
  { value: "film", label: "Film" },
];

const PHASE_FILTERS: Array<{ value: number | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: 1, label: "P1" },
  { value: 2, label: "P2" },
  { value: 3, label: "P3" },
  { value: 4, label: "Multiverse" },
];

export function McuCanvasApp({ graphData }: McuCanvasAppProps) {
  const cutoff = useSpoilerStore((s) => s.cutoff);
  const viewMode = useCanvasStore((s) => s.viewMode);
  const setViewMode = useCanvasStore((s) => s.setViewMode);
  const phaseFilter = useCanvasStore((s) => s.phaseFilter);
  const setPhaseFilter = useCanvasStore((s) => s.setPhaseFilter);
  const setSearchOpen = useCanvasStore((s) => s.setSearchOpen);
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const highlight = useCanvasStore((s) => s.highlight);
  const clearHighlight = useCanvasStore((s) => s.clearHighlight);

  const filtered = useMemo(
    () => filterGraphBySpoiler(graphData, cutoff),
    [graphData, cutoff]
  );

  useEffect(() => {
    if (selectedNodeId && !filtered.nodeMap.has(selectedNodeId)) {
      selectNode(null);
    }
    if (
      highlight.active &&
      highlight.nodeIds.some((id) => !filtered.nodeMap.has(id))
    ) {
      clearHighlight();
    }
  }, [filtered, selectedNodeId, selectNode, highlight, clearHighlight]);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative h-screen w-screen overflow-hidden bg-white text-[#141414]">
        {/* Architectural Hairline Editorial Top Bar (inspired by adenekan.me) */}
        <header className="fixed inset-x-0 top-0 z-30 flex h-13 items-center justify-between gap-4 border-b border-[#e6e6e6] bg-white/88 px-5 backdrop-blur-md">
          {/* Left: Marvel Atlas Brand Mark + Quiet Inline Phase Filter */}
          <div className="flex items-center gap-4">
            <h1 className="flex items-center">
              <MarvelAtlasLogo size="sm" variant="light" />
            </h1>

            {viewMode !== "film" && (
              <>
                <span className="hidden h-3.5 w-[1px] bg-[#e6e6e6] sm:block" />
                <nav
                  aria-label="Filter by MCU Phase"
                  className="hidden items-center gap-1 sm:flex"
                >
                  {PHASE_FILTERS.map((p) => {
                    const active = phaseFilter === p.value;
                    return (
                      <button
                        key={String(p.value)}
                        type="button"
                        onClick={() => setPhaseFilter(p.value)}
                        className={cn(
                          "rounded-md px-2 py-1 text-[12px] transition-colors",
                          active
                            ? "bg-[#E50920]/10 font-medium text-[#E50920]"
                            : "text-[#8a8984] hover:text-[#09090B]"
                        )}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </nav>
              </>
            )}
          </div>

          {/* Center: Native Light Liquid Glass View Switcher */}
          <div className="hidden lg:block">
            <GlassTabs<ViewMode>
              aria-label="Canvas mode"
              size="sm"
              value={viewMode}
              onValueChange={setViewMode}
              options={VIEW_OPTIONS}
              highlightClassName="bg-white text-[#141414] shadow-xs"
              className="border border-[#e6e6e6] bg-[#f7f7f7] text-[#6f6e69]"
            />
          </div>

          {/* Right: Quiet Editorial Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search MCU nodes"
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-[12px] text-[#6f6e69] transition-colors hover:border-[#d4d4d4] hover:text-[#141414]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <Kbd keys={["mod", "K"]} size="sm" />
            </button>

            <SpoilerToggle releases={graphData.releases} />
            <AboutDialog />
          </div>
        </header>

        {/* Full-bleed Pure White Canvas */}
        <main className="h-full w-full pt-13">
          <GraphCanvas
            nodes={filtered.nodes}
            edges={filtered.edges}
            releases={graphData.releases}
          />
        </main>

        {/* Floating Bottom-Center AI Guide Dock */}
        <ChatPanel nodeMap={filtered.nodeMap} />

        {/* Quiet Bottom-Edge Attribution */}
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-7 items-center justify-between px-5 font-mono text-[10px] text-[#8a8984]">
          <span className="truncate">
            Unofficial fan project · Not affiliated with Marvel or Disney
          </span>
          <span className="hidden truncate sm:inline">
            MCU Wiki &amp; Marvel Database (CC BY-SA 3.0)
          </span>
        </footer>

        {/* Overlays */}
        <CommandSearch nodes={filtered.nodes} />
        <NodeDetailSheet
          nodeMap={filtered.nodeMap}
          edges={filtered.edges}
          releases={graphData.releases}
        />
        <WatchedDialog releases={graphData.releases} />
      </div>
    </TooltipProvider>
  );
}
