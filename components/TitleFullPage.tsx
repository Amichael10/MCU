"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileText,
  Quote,
  Sparkles,
} from "lucide-react";
import {
  NODE_TYPE_META,
  type GraphEdge,
  type GraphNode,
} from "@/lib/graph/types";
import { FormattedPlot } from "@/components/FormattedPlot";
import { MarvelAtlasLogo } from "@/components/MarvelAtlasLogo";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface FilmDossierData {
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

interface TitleFullPageProps {
  node: GraphNode;
  dossier: FilmDossierData | null;
  linked: Array<{ entity: GraphNode; relation: string }>;
  relatedEdges: GraphEdge[];
}

function cleanQuoteText(text: string): string {
  return text.replace(/\[\[|\]\]/g, "").trim();
}

export function TitleFullPage({ node, dossier, linked }: TitleFullPageProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "plot" | "script">(
    "overview"
  );
  const [embedPdf, setEmbedPdf] = useState(false);
  const meta = NODE_TYPE_META[node.type];
  const isMedia = node.type === "film" || node.type === "show";

  return (
    <div className="min-h-screen bg-white text-[#141414]">
      {/* Architectural Top Bar */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-[#e6e6e6] bg-white/90 px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#6f6e69] transition-colors hover:text-[#09090B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to</span>
            <MarvelAtlasLogo size="sm" variant="light" />
          </Link>
        </div>
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#9699A1]">
          Phase {node.phase} · {node.inUniverseDate?.display ?? "MCU"}
        </span>
      </header>

      {/* Editorial 2-Column Article Layout */}
      <main className="mx-auto grid max-w-5xl gap-10 px-6 py-10 md:grid-cols-[280px_1fr]">
        {/* Sticky Left Poster Column */}
        <aside className="space-y-4 md:sticky md:top-20 md:self-start">
          {node.imageUrl ? (
            <div className="overflow-hidden rounded-[16px] border border-[#e6e6e6] bg-[#f7f7f7] shadow-[0_14px_34px_-14px_rgba(20,20,20,0.16)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={node.imageUrl}
                alt={node.label}
                referrerPolicy="no-referrer"
                className="aspect-[2/3] w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center rounded-[16px] border border-[#e6e6e6] bg-[#f7f7f7] font-display text-4xl text-[#141414]">
              {node.label.slice(0, 2).toUpperCase()}
            </div>
          )}

          {dossier && (
            <div className="space-y-2.5 rounded-xl border border-[#e6e6e6] bg-[#f7f7f7] p-4 text-xs">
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
              {dossier.writers && (
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
                    Writers
                  </p>
                  <p className="mt-0.5 font-medium text-[#141414]">
                    {dossier.writers}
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
        </aside>

        {/* Right Editorial Content */}
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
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

          <h1 className="mt-3 font-display text-5xl font-normal leading-[1.05] tracking-tight text-[#141414]">
            {node.label}
          </h1>

          {dossier?.tagline && (
            <p className="mt-2 font-display text-lg italic text-[#6f6e69]">
              &ldquo;{dossier.tagline}&rdquo;
            </p>
          )}

          {/* Section Tabs */}
          {isMedia && (
            <div className="mt-6 flex items-center gap-1 border-b border-[#e6e6e6] pb-3">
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
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    activeTab === key
                      ? "bg-[#141414] text-white"
                      : "text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-6">
            {activeTab === "overview" && (
              <div className="space-y-6">
                <p className="text-[15px] leading-relaxed text-[#3f3e3b]">
                  {node.longDescription}
                </p>

                {linked.length > 0 && (
                  <section className="border-t border-[#e6e6e6] pt-6">
                    <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#8a8984]">
                      Connected Characters, Artifacts &amp; Events ({linked.length})
                    </h2>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {linked.map(({ entity, relation }) => (
                        <Link
                          key={entity.id}
                          href={`/title/${encodeURIComponent(entity.id)}`}
                          className="flex items-center gap-3 rounded-xl border border-[#e6e6e6] bg-[#f7f7f7]/70 p-2.5 transition-colors hover:border-[#cfcfcf] hover:bg-white"
                        >
                          {entity.imageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={entity.imageUrl}
                              alt={entity.label}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 shrink-0 rounded-full border border-[#e6e6e6] object-cover object-top"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e6e6e6] bg-white font-mono text-[11px] text-[#6f6e69]">
                              {entity.label.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#141414]">
                              {entity.label}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#8a8984]">
                              {relation || NODE_TYPE_META[entity.type].label}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {activeTab === "plot" && (
              <FormattedPlot text={dossier?.plot || node.longDescription} />
            )}

            {activeTab === "script" && (
              <div className="space-y-5">
                {dossier?.screenplayUrl && (
                  <div className="rounded-xl border border-[#e6e6e6] bg-[#f3efe6]/70 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6f6e69]">
                          Official Shooting Script (PDF)
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-[#141414]">
                          {node.label} — Complete Screenplay
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEmbedPdf((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4d4d4] bg-white px-3 py-1.5 text-xs font-medium text-[#141414] transition-colors hover:bg-[#f7f7f7]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {embedPdf ? "Hide Reader" : "Read Inline"}
                        </button>
                        <a
                          href={dossier.screenplayUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#141414] px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                        >
                          Open PDF
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    {embedPdf && (
                      <iframe
                        src={dossier.screenplayUrl}
                        title={`${node.label} Screenplay PDF`}
                        className="mt-4 h-[70vh] w-full rounded-lg border border-[#e6e6e6] bg-white"
                      />
                    )}
                  </div>
                )}

                {dossier?.quotes && dossier.quotes.length > 0 && (
                  <div className="space-y-3">
                    {dossier.quotes.map((q, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#e6e6e6] bg-[#f7f7f7] p-4"
                      >
                        {q.speaker && (
                          <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-widest text-[#8a8984]">
                            {cleanQuoteText(q.speaker)}
                          </p>
                        )}
                        <p className="font-mono text-[12.5px] leading-relaxed text-[#141414]">
                          &ldquo;{cleanQuoteText(q.line)}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Attribution */}
          <footer className="mt-10 border-t border-[#e6e6e6] pt-4 font-mono text-[10.5px] text-[#8a8984]">
            <a
              href={node.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#141414] underline decoration-[#cfcfcf] underline-offset-2 hover:decoration-[#141414]"
            >
              Full MCU Wiki Page
              <ExternalLink className="h-3 w-3" />
            </a>
            <span className="mx-2">·</span>
            <span>CC BY-SA 3.0 · Unofficial fan project</span>
          </footer>
        </article>
      </main>
    </div>
  );
}
