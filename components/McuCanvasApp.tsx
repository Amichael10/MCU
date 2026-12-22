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
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-8 items-center justify-between gap-3 px-5 font-mono text-[10px] text-[#8a8984]">
          <span className="truncate">
            Unofficial fan project · Not affiliated with Marvel or Disney
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden truncate sm:inline">
              MCU Wiki &amp; Marvel Database (CC BY-SA 3.0)
            </span>
            <a
              href="https://github.com/Amichael10/MCU"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contribute on GitHub — Amichael10/MCU"
              title="Contribute on GitHub"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[#6f6e69] transition-colors hover:bg-[#f5f5f5] hover:text-[#09090B]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
              <span className="hidden md:inline">GitHub</span>
            </a>
          </div>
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
