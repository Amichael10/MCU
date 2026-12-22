"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Layers } from "lucide-react";
import { NODE_TYPE_META, type NodeType } from "@/lib/graph/types";
import { Button } from "@/components/ui/button";

interface LegendProps {
  counts: Partial<Record<NodeType, number>>;
}

const ORDERED_TYPES: NodeType[] = [
  "film",
  "character",
  "event",
  "artifact",
  "team",
  "location",
  "show",
];

export function Legend({ counts }: LegendProps) {
  const [open, setOpen] = useState(true);

  return (
    <div
      aria-label="Canvas legend"
      className="rounded-xl border border-border/70 bg-card/85 p-2.5 text-xs shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          Legend
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Collapse legend" : "Expand legend"}
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>

      {open && (
        <ul className="mt-2 space-y-1.5">
          {ORDERED_TYPES.filter((t) => (counts[t] ?? 0) > 0).map((type) => {
            const meta = NODE_TYPE_META[type];
            return (
              <li
                key={type}
                className="flex items-center justify-between gap-4 text-[11px]"
              >
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.hex }}
                  />
                  {meta.label}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground/80">
                  {counts[type] ?? 0}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
