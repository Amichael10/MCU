"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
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
import { WatchedDialog } from "@/components/spoiler/WatchedDialog";
import { Kbd } from "@/components/ui/kbd";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface McuCanvasAppProps {
  graphData: GraphData;
}

const PRIMARY_VIEWS: readonly GlassTabOption<ViewMode>[] = [
  { value: "timeline-release", label: "Journey" },
  { value: "graph", label: "Network" },
];

const ALL_VIEWS: Array<{ value: ViewMode; label: string }> = [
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
  const setSpoilerDialogOpen = useSpoilerStore((s) => s.setDialogOpen);
  const viewMode = useCanvasStore((s) => s.viewMode);
  const setViewMode = useCanvasStore((s) => s.setViewMode);
  const phaseFilter = useCanvasStore((s) => s.phaseFilter);
  const setPhaseFilter = useCanvasStore((s) => s.setPhaseFilter);
  const setSearchOpen = useCanvasStore((s) => s.setSearchOpen);
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const highlight = useCanvasStore((s) => s.highlight);
  const clearHighlight = useCanvasStore((s) => s.clearHighlight);

  const [menuOpen, setMenuOpen] = useState(false);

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

  const spoilerLabel =
    cutoff === "all"
      ? "All MCU"
      : cutoff === "none"
        ? "No Films"
        : (() => {
            const rel = graphData.releases.find((r) => r.id === cutoff);
            return rel ? `Thru ${rel.title}` : cutoff;
          })();

  const hasActiveFilter =
    phaseFilter !== "all" ||
    cutoff !== "all" ||
    viewMode === "timeline-chronology" ||
    viewMode === "film";

  return (
    <TooltipProvider delayDuration={200}>
      <div className="relative h-[100dvh] w-screen overflow-hidden bg-white text-[#09090B]">
        {/* Minimal Editorial Top Bar — 3 clean zones on desktop, 2 icon actions on mobile */}
        <header className="fixed inset-x-0 top-0 z-30 flex h-12 items-center justify-between gap-3 border-b border-[#e6e6e6] bg-white/90 px-3 backdrop-blur-md sm:h-13 sm:px-5">
          {/* Left: Marvel Atlas Brand Mark */}
          <h1 className="flex shrink-0 items-center">
            <MarvelAtlasLogo size="sm" variant="light" />
          </h1>

          {/* Center (Desktop only): Clean 2-mode switcher */}
          <div className="hidden md:block">
            <GlassTabs<ViewMode>
              aria-label="Canvas mode"
              size="sm"
              value={
                viewMode === "graph" || viewMode === "film"
                  ? "graph"
                  : "timeline-release"
              }
              onValueChange={setViewMode}
              options={PRIMARY_VIEWS}
              highlightClassName="bg-white text-[#09090B] shadow-xs"
              className="border border-[#e6e6e6] bg-[#f7f7f7] text-[#6f6e69]"
            />
          </div>

          {/* Right: Search + Unified Controls Popover */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search MCU"
              className="inline-flex h-8 w-8 items-center justify-center gap-2 rounded-lg border border-[#e6e6e6] bg-white text-[12px] text-[#6f6e69] transition-colors hover:border-[#d4d4d4] hover:text-[#09090B] sm:w-auto sm:px-2.5"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden md:inline-flex">
                <Kbd keys={["mod", "K"]} size="sm" />
              </span>
            </button>

            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="View, phase filter, and spoiler settings"
                  className={cn(
                    "relative inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-lg border bg-white text-[12px] transition-colors sm:w-auto sm:px-2.5",
                    hasActiveFilter
                      ? "border-[#E50920]/40 text-[#09090B]"
                      : "border-[#e6e6e6] text-[#6f6e69] hover:border-[#d4d4d4] hover:text-[#09090B]"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Filter</span>
                  {hasActiveFilter && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E50920] sm:static"
                    />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-[272px] rounded-2xl border border-[#e6e6e6] bg-white/98 p-3.5 shadow-xl backdrop-blur-xl"
              >
                <div className="space-y-4">
                  {/* View Mode */}
                  <div>
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9699A1]">
                      Canvas View
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ALL_VIEWS.map((opt) => {
                        const active = viewMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setViewMode(opt.value);
                              setMenuOpen(false);
                            }}
                            className={cn(
                              "rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors",
                              active
                                ? "border-[#09090B] bg-[#09090B] text-white"
                                : "border-[#e6e6e6] bg-white text-[#6f6e69] hover:border-[#d4d4d4] hover:text-[#09090B]"
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Phase Filter */}
                  {viewMode !== "film" && (
                    <div>
                      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9699A1]">
                        Phase
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PHASE_FILTERS.map((p) => {
                          const active = phaseFilter === p.value;
                          return (
                            <button
                              key={String(p.value)}
                              type="button"
                              onClick={() => setPhaseFilter(p.value)}
                              className={cn(
                                "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                                active
                                  ? "bg-[#E50920]/10 text-[#E50920]"
                                  : "bg-[#f5f5f5] text-[#6f6e69] hover:text-[#09090B]"
                              )}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Spoiler Shield + About */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#e6e6e6] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setSpoilerDialogOpen(true);
                      }}
                      className="inline-flex flex-1 items-center gap-2 rounded-lg border border-[#e6e6e6] bg-[#fafafa] px-2.5 py-1.5 text-xs font-medium text-[#09090B] transition-colors hover:border-[#d4d4d4] hover:bg-[#f5f5f5]"
                    >
                      {cutoff === "all" ? (
                        <Eye className="h-3.5 w-3.5 text-[#9699A1]" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 text-[#E50920]" />
                      )}
                      <span className="truncate">{spoilerLabel}</span>
                    </button>
                    <AboutDialog />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        {/* Full-bleed Pure White Canvas */}
        <main className="h-full w-full pt-12 sm:pt-13">
          <GraphCanvas
            nodes={filtered.nodes}
            edges={filtered.edges}
            releases={graphData.releases}
          />
        </main>

        {/* Floating AI Guide Dock */}
        <ChatPanel nodeMap={filtered.nodeMap} />

        {/* Quiet Bottom-Edge Attribution */}
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-7 items-center justify-between gap-2 px-3 font-mono text-[9.5px] text-[#9699A1] sm:h-8 sm:px-5 sm:text-[10px]">
          <span className="truncate">
            <span className="sm:hidden">Unofficial fan project</span>
            <span className="hidden sm:inline">
              Unofficial fan project · Not affiliated with Marvel or Disney
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden truncate md:inline">
              MCU Wiki &amp; Marvel Database (CC BY-SA 3.0)
            </span>
            <a
              href="https://github.com/Amichael10/MCU"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contribute on GitHub — Amichael10/MCU"
              title="Contribute on GitHub"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[#6f6e69] transition-colors hover:bg-[#f5f5f5] hover:text-[#09090B]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
              <span className="hidden sm:inline">GitHub</span>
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
