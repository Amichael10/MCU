"use client";

import { Eye, ShieldCheck } from "lucide-react";
import type { MediaRelease } from "@/lib/graph/types";
import { useSpoilerStore } from "@/lib/store/spoiler-store";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SpoilerToggleProps {
  releases: MediaRelease[];
}

export function SpoilerToggle({ releases }: SpoilerToggleProps) {
  const cutoff = useSpoilerStore((s) => s.cutoff);
  const setDialogOpen = useSpoilerStore((s) => s.setDialogOpen);

  const label =
    cutoff === "all"
      ? "All MCU"
      : cutoff === "none"
        ? "No Films"
        : (() => {
            const rel = releases.find((r) => r.id === cutoff);
            return rel ? `Thru ${rel.title}` : cutoff;
          })();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          aria-label="Change spoiler cutoff settings"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e6e6e6] bg-white px-2.5 text-[12px] text-[#6f6e69] transition-colors hover:border-[#d4d4d4] hover:text-[#141414]"
        >
          {cutoff === "all" ? (
            <Eye className="h-3.5 w-3.5 text-[#8a8984]" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 text-[#141414]" />
          )}
          <span className="max-w-[120px] truncate">{label}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        Spoiler Shield — click to adjust watched cutoff
      </TooltipContent>
    </Tooltip>
  );
}
