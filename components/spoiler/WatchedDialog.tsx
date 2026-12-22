"use client";

import { useState } from "react";
import { Check, Eye, ShieldAlert, Sparkles } from "lucide-react";
import type { MediaRelease, SpoilerCutoff } from "@/lib/graph/types";
import { useSpoilerStore } from "@/lib/store/spoiler-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface WatchedDialogProps {
  releases: MediaRelease[];
}

export function WatchedDialog({ releases }: WatchedDialogProps) {
  const cutoff = useSpoilerStore((s) => s.cutoff);
  const dialogOpen = useSpoilerStore((s) => s.dialogOpen);
  const setDialogOpen = useSpoilerStore((s) => s.setDialogOpen);
  const completeOnboarding = useSpoilerStore((s) => s.completeOnboarding);

  const [draftOverride, setDraftOverride] = useState<SpoilerCutoff | null>(null);
  const draft = draftOverride ?? cutoff;

  const handleOpenChange = (open: boolean) => {
    if (!open) setDraftOverride(null);
    setDialogOpen(open);
  };

  const orderedReleases = [...releases].sort(
    (a, b) => a.releaseOrder - b.releaseOrder
  );

  const draftOrder =
    draft === "all"
      ? Number.POSITIVE_INFINITY
      : draft === "none"
        ? 0
        : releases.find((r) => r.id === draft)?.releaseOrder ?? 0;

  return (
    <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-lg flex-col gap-0 overflow-hidden border-black/10 bg-white p-0 text-slate-900 shadow-2xl">
        <DialogHeader className="shrink-0 border-b border-black/8 px-6 pb-4 pt-5">
          <div className="flex items-center gap-2 text-sky-600">
            <ShieldAlert className="h-4 w-4" />
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider">
              Spoiler Shield
            </span>
          </div>
          <DialogTitle className="mt-1 font-display text-xl text-slate-950">
            What have you watched so far?
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-500">
            Pick your latest MCU release. Anything revealed afterward is hidden
            from the canvas, search, and AI guide.
          </DialogDescription>
        </DialogHeader>

        {/* Quick Presets */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-black/8 bg-slate-50 px-6 py-3">
          <Button
            type="button"
            variant={draft === "all" ? "default" : "outline"}
            size="sm"
            className="h-8 flex-1 gap-1.5 rounded-full text-xs"
            onClick={() => setDraftOverride("all")}
          >
            <Eye className="h-3.5 w-3.5" />
            Everything
          </Button>
          <Button
            type="button"
            variant={draft === "film:avengers-endgame-2019" ? "default" : "outline"}
            size="sm"
            className="h-8 flex-1 gap-1.5 rounded-full text-xs"
            onClick={() => setDraftOverride("film:avengers-endgame-2019")}
          >
            Infinity Saga
          </Button>
          <Button
            type="button"
            variant={draft === "film:the-avengers-2012" ? "default" : "outline"}
            size="sm"
            className="h-8 flex-1 gap-1.5 rounded-full text-xs"
            onClick={() => setDraftOverride("film:the-avengers-2012")}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Phase 1
          </Button>
        </div>

        {/* Bounded scrollable release list */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
          <div className="space-y-1.5">
            {orderedReleases.map((rel) => {
              const isIncluded = rel.releaseOrder <= draftOrder;
              const isSelectedCutoff = draft === rel.id;
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => setDraftOverride(rel.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-all",
                    isSelectedCutoff
                      ? "border-slate-900 bg-slate-900/5 text-slate-950"
                      : isIncluded
                        ? "border-black/8 bg-white text-slate-900 hover:border-black/20"
                        : "border-black/5 bg-slate-50/50 text-slate-400 hover:border-black/15 hover:text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-semibold",
                        isIncluded
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-black/15 text-slate-400"
                      )}
                    >
                      {isIncluded ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        rel.releaseOrder
                      )}
                    </span>
                    <div>
                      <p className="text-xs font-medium">{rel.title}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        Phase {rel.phase} · {rel.year}
                      </p>
                    </div>
                  </div>
                  {isSelectedCutoff && (
                    <Badge
                      variant="secondary"
                      className="rounded-full bg-slate-900 text-[10px] text-white"
                    >
                      Cutoff
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <DialogFooter className="shrink-0 flex-row items-center justify-between gap-2 border-t border-black/8 bg-slate-50 px-6 py-3.5">
          <p className="text-[11px] text-slate-500">
            Saved locally in your browser.
          </p>
          <Button
            type="button"
            size="sm"
            className="rounded-full px-5"
            onClick={() => {
              completeOnboarding(draft);
              setDraftOverride(null);
            }}
          >
            Apply Spoiler Cutoff
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
