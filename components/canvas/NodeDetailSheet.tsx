"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  Focus,
  GitBranch,
  Maximize2,
  Minimize2,
  Quote,
  Sparkles,
  X,
} from "lucide-react";
import {
  EDGE_TYPE_LABELS,
  NODE_TYPE_META,
  type GraphEdge,
  type GraphNode,
  type MediaRelease,
} from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { FormattedPlot } from "@/components/FormattedPlot";
import { GlassButton } from "@/components/liquid-glass";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface FilmDossier {
  id: string;
  title: string;
  year?: number;
  phase?: number;
  director?: string;
  writers?: string;
  runtime?: string;
  releaseDate?: string;
  tagline?: string;
  plot?: string;
  quotes?: Array<{ line: string; speaker?: string }>;
  screenplayUrl?: string;
  screenplaySource?: string;
  sourceUrl?: string;
}

interface NodeDetailSheetProps {
  nodeMap: Map<string, GraphNode>;
  edges: GraphEdge[];
  releases: MediaRelease[];
}

type DossierTab = "overview" | "plot" | "script";

const SILK_EASE = [0.16, 1, 0.3, 1] as const;

function cleanQuoteText(text: string): string {
  return text.replace(/\[\[|\]\]/g, "").trim();
}

export function NodeDetailSheet({
  nodeMap,
  edges,
  releases,
}: NodeDetailSheetProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const flyToNode = useCanvasStore((s) => s.flyToNode);
  const applyHighlight = useCanvasStore((s) => s.applyHighlight);
  const setActiveFilmId = useCanvasStore((s) => s.setActiveFilmId);

  const [activeTab, setActiveTab] = useState<DossierTab>("overview");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dossierCache, setDossierCache] = useState<
    Record<string, FilmDossier | null>
  >({});

  const stripRef = useRef<HTMLDivElement | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const node = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null;
  const meta = node ? NODE_TYPE_META[node.type] : null;
  const isMedia = node?.type === "film" || node?.type === "show";
  const dossier = node ? dossierCache[node.id] ?? null : null;

  useEffect(() => {
    if (!node || !isMedia) return;
    if (node.id in dossierCache) return;

    let cancelled = false;
    fetch(`/api/dossier/${encodeURIComponent(node.id)}`)
      .then((r) => r.json())
      .then((data: { dossier?: FilmDossier | null }) => {
        if (!cancelled) {
          setDossierCache((prev) => ({
            ...prev,
            [node.id]: data.dossier ?? null,
          }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDossierCache((prev) => ({ ...prev, [node.id]: null }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [node, isMedia, dossierCache]);

  // Smoothly center the active mini-poster in the horizontal bottom strip
  useEffect(() => {
    if (!node || isFullscreen) return;
    activeThumbRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [node, isFullscreen, reducedMotion]);

  const firstRelease =
    node && !isMedia
      ? releases.find((r) => r.id === node.firstAppearance)
      : null;

  const relatedEdges = useMemo(
    () =>
      node
        ? edges.filter((e) => e.source === node.id || e.target === node.id)
        : [],
    [node, edges]
  );

  const linkedEntities = useMemo(() => {
    if (!node) return [];
    const seen = new Set<string>();
    const list: Array<{ entity: GraphNode; relation: string }> = [];
    for (const edge of relatedEdges) {
      const otherId = edge.source === node.id ? edge.target : edge.source;
      if (seen.has(otherId)) continue;
      const other = nodeMap.get(otherId);
      if (!other) continue;
      seen.add(otherId);
      list.push({
        entity: other,
        relation: edge.type === "appears_in" ? "" : EDGE_TYPE_LABELS[edge.type],
      });
    }
    return list;
  }, [node, relatedEdges, nodeMap]);

  const outlineNodes = useMemo(() => {
    if (!node) return [];
    const sameType = Array.from(nodeMap.values()).filter((n) =>
      isMedia ? n.type === "film" || n.type === "show" : n.type === node.type
    );
    if (isMedia) {
      return sameType.sort(
        (a, b) => (a.releaseOrder ?? 99) - (b.releaseOrder ?? 99)
      );
    }
    return sameType.slice(0, 14);
  }, [node, nodeMap, isMedia]);

  const currentIdx = node
    ? outlineNodes.findIndex((n) => n.id === node.id)
    : -1;
  const prevNode = currentIdx > 0 ? outlineNodes[currentIdx - 1] : null;
  const nextNode =
    currentIdx >= 0 && currentIdx < outlineNodes.length - 1
      ? outlineNodes[currentIdx + 1]
      : null;

  const closeModal = () => {
    setIsFullscreen(false);
    selectNode(null);
  };

  const navigateTo = (id: string) => {
    setActiveTab("overview");
    selectNode(id);
  };

  const openDedicatedPage = () => {
    if (!node) return;
    const href = `/title/${encodeURIComponent(node.id)}`;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (doc.startViewTransition && !reducedMotion) {
      doc.startViewTransition(() => {
        router.push(href);
      });
    } else {
      router.push(href);
    }
  };

  useEffect(() => {
    if (!node) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
        selectNode(null);
      }
      if (e.key === "ArrowLeft" && prevNode) {
        setActiveTab("overview");
        selectNode(prevNode.id);
      }
      if (e.key === "ArrowRight" && nextNode) {
        setActiveTab("overview");
        selectNode(nextNode.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [node, prevNode, nextNode, selectNode]);

  const dur = (s: number) => (reducedMotion ? 0 : s);

  return (
    <AnimatePresence>
      {node && meta && (
        <motion.div
          key="dossier-backdrop"
          initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
          animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
          exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
          transition={{ duration: dur(0.42), ease: SILK_EASE }}
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label={node.label}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/78"
        >
          {/* Ambient cross-dissolving poster color bloom */}
          <AnimatePresence mode="wait">
            {node.imageUrl && !isFullscreen && (
              <motion.div
                key={`aura-${node.id}`}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 1.15 }}
                animate={{ opacity: 0.2, scale: 1.25 }}
                exit={{ opacity: 0, scale: 1.18 }}
                transition={{ duration: dur(0.6), ease: SILK_EASE }}
                className="pointer-events-none fixed inset-0 overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={node.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover blur-[110px] saturate-150"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Silky 60fps Morphing Dossier Container (Overlay <-> Full-Screen) */}
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.95,
              y: 16,
              filter: "blur(12px)",
              width: "min(920px, calc(100vw - 1.5rem))",
              height: "min(72dvh, 620px)",
              borderRadius: 24,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: isFullscreen ? 0 : -48,
              filter: "blur(0px)",
              width: isFullscreen
                ? "100vw"
                : "min(920px, calc(100vw - 1.5rem))",
              height: isFullscreen ? "100dvh" : "min(72dvh, 620px)",
              borderRadius: isFullscreen ? 0 : 24,
            }}
            exit={{
              opacity: 0,
              scale: 0.97,
              y: -10,
              filter: "blur(10px)",
            }}
            transition={{ duration: dur(0.44), ease: SILK_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "relative flex flex-col overflow-hidden bg-white/95 shadow-[0_30px_90px_-24px_rgba(20,20,20,0.22)] backdrop-blur-2xl md:flex-row",
              isFullscreen ? "border-0" : "border border-[#e6e6e6]"
            )}
          >
            {/* Top-right Window Controls */}
            <div className="absolute right-4 top-4 z-30 flex items-center gap-1.5">
              <button
                type="button"
                onClick={openDedicatedPage}
                title="Open as its own page"
                aria-label="Open as its own page"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#e6e6e6] bg-white/90 px-2.5 text-[11px] font-medium text-[#6f6e69] backdrop-blur-md transition-colors hover:border-[#cfcfcf] hover:text-[#141414]"
              >
                <span className="hidden sm:inline">Open page</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                title={isFullscreen ? "Exit full screen" : "Expand full screen"}
                aria-label={
                  isFullscreen ? "Exit full screen" : "Expand full screen"
                }
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6e6e6] bg-white/90 text-[#6f6e69] backdrop-blur-md transition-colors hover:border-[#cfcfcf] hover:text-[#141414]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close detail view"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6e6e6] bg-white/90 text-[#6f6e69] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:text-[#141414] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Inner Cross-Dissolve when switching chapters */}
            <AnimatePresence mode="wait">
              <motion.div
                key={node.id}
                initial={{ opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(6px)" }}
                transition={{ duration: dur(0.32), ease: SILK_EASE }}
                className="flex h-full w-full flex-col overflow-hidden md:flex-row"
              >
                {/* Left Poster / Portrait */}
                {node.imageUrl ? (
                  <div
                    className={cn(
                      "relative shrink-0 overflow-hidden bg-[#f7f7f7] transition-[width] duration-400 md:border-r md:border-[#e6e6e6]",
                      isFullscreen
                        ? "h-52 w-full sm:h-64 md:h-full md:w-[380px] lg:w-[430px]"
                        : "h-40 w-full sm:h-52 md:h-full md:w-[290px]"
                    )}
                  >
                    <motion.img
                      src={node.imageUrl}
                      alt={node.label}
                      referrerPolicy="no-referrer"
                      initial={{ opacity: 0, scale: 1.07, filter: "blur(14px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      transition={{ duration: dur(0.56), ease: SILK_EASE }}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : (
                  <div className="flex h-40 w-full shrink-0 flex-col items-center justify-center border-b border-[#e6e6e6] bg-[#f7f7f7] p-6 md:h-full md:w-[230px] md:border-b-0 md:border-r">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#e6e6e6] bg-white font-display text-2xl text-[#141414]">
                      {node.label
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                  </div>
                )}

                {/* Right Editorial Content Column */}
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <div
                    className={cn(
                      "shrink-0 border-b border-[#e6e6e6] pb-3 pt-4 sm:pb-4 sm:pt-6",
                      isFullscreen ? "px-5 sm:px-10" : "px-4 sm:px-6"
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 pr-28 sm:pr-36">
                      <Badge
                        variant="outline"
                        className="rounded-full border-[#e6e6e6] font-mono text-[10px] uppercase tracking-wider text-[#6f6e69]"
                      >
                        {meta.label}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="rounded-full bg-[#f3efe6] font-mono text-[10px] uppercase text-[#141414]"
                      >
                        Phase {node.phase}
                      </Badge>
                      {node.inUniverseDate && (
                        <Badge
                          variant="outline"
                          className="rounded-full border-[#e6e6e6] font-mono text-[10px] text-[#6f6e69]"
                        >
                          {node.inUniverseDate.display}
                        </Badge>
                      )}
                    </div>

                    <h2
                      className={cn(
                        "mt-1.5 font-display font-normal leading-tight tracking-tight text-[#09090B] sm:mt-2",
                        isFullscreen
                          ? "text-2xl sm:text-4xl lg:text-5xl"
                          : "text-xl sm:text-3xl lg:text-4xl"
                      )}
                    >
                      {node.label}
                    </h2>

                    {dossier?.tagline && (
                      <p className="mt-1 font-display text-sm italic text-[#6f6e69]">
                        &ldquo;{dossier.tagline}&rdquo;
                      </p>
                    )}

                    {isMedia && (
                      <div className="mt-4 flex items-center gap-1">
                        {(
                          [
                            ["overview", "Overview", Sparkles],
                            ["plot", "Full Plot", BookOpen],
                            ["script", "Script & Quotes", Quote],
                          ] as const
                        ).map(([key, label, Icon]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setActiveTab(key)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                              activeTab === key
                                ? "bg-[#141414] text-white"
                                : "text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
                            )}
                          >
                            <Icon className="h-3 w-3" />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Scrollable Tab Body */}
                  <div
                    className={cn(
                      "min-h-0 flex-1 overflow-y-auto py-5",
                      isFullscreen ? "px-8 sm:px-12" : "px-6"
                    )}
                  >
                    <div className={isFullscreen ? "max-w-3xl" : undefined}>
                      {activeTab === "overview" && (
                        <div className="space-y-4">
                          <p className="text-[13.5px] leading-[1.7] text-[#6f6e69]">
                            {node.longDescription}
                          </p>

                          {isMedia && dossier && (
                            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#e6e6e6] bg-[#f7f7f7] p-3.5 text-xs">
                              {dossier.director && (
                                <div>
                                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
                                    Director
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#141414]">
                                    {dossier.director}
                                  </p>
                                </div>
                              )}
                              {dossier.releaseDate && (
                                <div>
                                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
                                    Release Date
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#141414]">
                                    {dossier.releaseDate}
                                  </p>
                                </div>
                              )}
                              {dossier.writers && (
                                <div className="col-span-2">
                                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
                                    Writers
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#141414]">
                                    {dossier.writers}
                                  </p>
                                </div>
                              )}
                              {dossier.runtime && (
                                <div>
                                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
                                    Runtime
                                  </p>
                                  <p className="mt-0.5 font-medium text-[#141414]">
                                    {dossier.runtime}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {firstRelease && (
                            <p className="text-xs text-[#6f6e69]">
                              First appearance:{" "}
                              <span className="font-medium text-[#141414]">
                                {firstRelease.title} ({firstRelease.year})
                              </span>
                            </p>
                          )}

                          <div className="flex flex-wrap gap-2">
                            <GlassButton
                              size="sm"
                              pull={false}
                              material="tinted"
                              icon={<Focus className="h-3.5 w-3.5" />}
                              className="h-8 bg-[#141414] px-3.5 text-xs text-white"
                              onClick={() => {
                                const neighborIds = [
                                  node.id,
                                  ...relatedEdges.map((e) =>
                                    e.source === node.id ? e.target : e.source
                                  ),
                                ];
                                closeModal();
                                applyHighlight({
                                  nodeIds: neighborIds,
                                  edgeIds: relatedEdges.map((e) => e.id),
                                  reason: `Connections of ${node.label}`,
                                });
                              }}
                            >
                              Highlight on Canvas
                            </GlassButton>
                            {isMedia && (
                              <GlassButton
                                size="sm"
                                pull={false}
                                icon={<GitBranch className="h-3.5 w-3.5" />}
                                className="h-8 px-3.5 text-xs text-[#141414]"
                                onClick={() => {
                                  closeModal();
                                  setActiveFilmId(node.id);
                                }}
                              >
                                Isolate Film View
                              </GlassButton>
                            )}
                          </div>

                          {linkedEntities.length > 0 && (
                            <div className="border-t border-[#e6e6e6] pt-4">
                              <h3 className="font-mono text-[10px] uppercase tracking-wider text-[#8a8984]">
                                Connections ({linkedEntities.length})
                              </h3>
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {linkedEntities
                                  .slice(0, 14)
                                  .map(({ entity, relation }) => (
                                    <button
                                      key={entity.id}
                                      type="button"
                                      onClick={() => {
                                        setIsFullscreen(false);
                                        flyToNode(entity.id, 1.05);
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e6e6] bg-[#f7f7f7] px-2.5 py-1 text-[11px] text-[#141414] transition-all hover:border-[#cfcfcf] hover:bg-white active:scale-95"
                                    >
                                      <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{
                                          backgroundColor:
                                            NODE_TYPE_META[entity.type].hex,
                                        }}
                                      />
                                      <span className="font-medium">
                                        {entity.label}
                                      </span>
                                      {relation && (
                                        <span className="text-[10px] text-[#8a8984]">
                                          · {relation}
                                        </span>
                                      )}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {activeTab === "plot" && (
                        <FormattedPlot
                          text={dossier?.plot || node.longDescription}
                        />
                      )}

                      {activeTab === "script" && (
                        <div className="space-y-4">
                          {dossier?.screenplayUrl && (
                            <div className="rounded-xl border border-[#e6e6e6] bg-[#f3efe6]/70 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6f6e69]">
                                    Official Screenplay PDF
                                  </p>
                                  <p className="mt-0.5 text-xs font-medium text-[#141414]">
                                    {node.label} — Full Shooting Script
                                  </p>
                                </div>
                                <a
                                  href={dossier.screenplayUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#141414] px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                                >
                                  Read Full Script (PDF)
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                          )}

                          {dossier?.quotes && dossier.quotes.length > 0 ? (
                            dossier.quotes.map((q, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-[#e6e6e6] bg-[#f7f7f7] p-4"
                              >
                                {q.speaker && (
                                  <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-widest text-[#8a8984]">
                                    {cleanQuoteText(q.speaker)}
                                  </p>
                                )}
                                <p className="font-mono text-[12px] leading-relaxed text-[#141414]">
                                  &ldquo;{cleanQuoteText(q.line)}&rdquo;
                                </p>
                              </div>
                            ))
                          ) : !dossier?.screenplayUrl ? (
                            <div className="rounded-xl border border-[#e6e6e6] bg-[#f7f7f7] p-4 text-xs text-[#6f6e69]">
                              No cached screenplay PDF or dialogue quotes for
                              this title yet.
                            </div>
                          ) : null}
                        </div>
                      )}

                      <div className="mt-6 border-t border-[#e6e6e6] pt-3 font-mono text-[10px] text-[#8a8984]">
                        <a
                          href={node.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#141414] underline decoration-[#cfcfcf] underline-offset-2 hover:decoration-[#141414]"
                        >
                          Full MCU Wiki Page
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <span className="mx-1.5">·</span>
                        <span>CC BY-SA 3.0</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Horizontal Mini-Poster Filmstrip BELOW Popup (scrolls smoothly left <-> right) */}
          <AnimatePresence>
            {outlineNodes.length > 1 && !isFullscreen && (
              <motion.div
                initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                transition={{
                  duration: dur(0.38),
                  delay: dur(0.08),
                  ease: SILK_EASE,
                }}
                onClick={(e) => e.stopPropagation()}
                className="fixed bottom-2.5 left-1/2 z-50 w-[min(920px,calc(100vw-1.5rem))] -translate-x-1/2 sm:bottom-4"
              >
                <div
                  ref={stripRef}
                  onWheel={(e) => {
                    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                      e.currentTarget.scrollLeft += e.deltaY;
                    }
                  }}
                  aria-label="Browse posters"
                  className="flex items-start gap-2 overflow-x-auto rounded-2xl border border-[#e6e6e6] bg-white/94 px-2.5 py-2 shadow-lg backdrop-blur-xl sm:gap-2.5 sm:px-3 sm:py-2.5"
                >
                  {outlineNodes.map((item) => {
                    const active = item.id === node.id;
                    return (
                      <button
                        key={item.id}
                        ref={active ? activeThumbRef : undefined}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={cn(
                          "group flex w-[50px] shrink-0 flex-col items-center rounded-xl p-1 text-center transition-all duration-200 sm:w-[64px]",
                          active
                            ? "bg-[#f3efe6] ring-1 ring-[#09090B]"
                            : "hover:bg-[#f7f7f7]"
                        )}
                      >
                        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-md border border-[#e6e6e6] bg-[#f7f7f7]">
                          {item.imageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.imageUrl}
                              alt={item.label}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className={cn(
                                "h-full w-full object-cover transition-transform duration-300",
                                active
                                  ? "scale-[1.03]"
                                  : "opacity-75 group-hover:scale-[1.03] group-hover:opacity-100"
                              )}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-[#8a8984]">
                              {item.label.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <span
                          className={cn(
                            "mt-1 line-clamp-1 w-full text-[9.5px] leading-tight",
                            active
                              ? "font-semibold text-[#141414]"
                              : "text-[#6f6e69] group-hover:text-[#141414]"
                          )}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
