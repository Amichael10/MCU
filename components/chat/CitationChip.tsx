"use client";

import { ExternalLink, Navigation } from "lucide-react";
import { NODE_TYPE_META, type GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";

interface CitationChipProps {
  node: GraphNode;
  showWikiLink?: boolean;
}

export function CitationChip({ node, showWikiLink = false }: CitationChipProps) {
  const flyToNode = useCanvasStore((s) => s.flyToNode);
  const meta = NODE_TYPE_META[node.type];

  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      <button
        type="button"
        onClick={() => flyToNode(node.id, 1.3)}
        title={`Fly to ${node.label} on canvas`}
        className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-sky-400/60 hover:bg-sky-500/15 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: meta.hex }}
        />
        <span>{node.label}</span>
        <Navigation className="h-2.5 w-2.5 text-muted-foreground" />
      </button>
      {showWikiLink && (
        <a
          href={node.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${node.label} on MCU Wiki`}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-sky-400"
        >
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      )}
    </span>
  );
}
