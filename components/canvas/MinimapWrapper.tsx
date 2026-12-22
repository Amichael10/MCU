"use client";

import { useReactFlow } from "@xyflow/react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";

interface MinimapWrapperProps {
  zoom: number;
}

export function MinimapWrapper({ zoom }: MinimapWrapperProps) {
  const reactFlow = useReactFlow();
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="pointer-events-auto absolute bottom-11 right-4 z-20 hidden items-center gap-2 md:flex">
      <div className="flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/85 p-1 shadow-md backdrop-blur-xl">
        <GlassButton
          size="sm"
          pull={false}
          onClick={() => reactFlow.zoomOut({ duration: 240 })}
          aria-label="Zoom out"
          className="h-7 w-7 px-0 text-slate-700"
        >
          <Minus className="h-3.5 w-3.5" />
        </GlassButton>
        <span
          aria-label={`Zoom level ${zoomPercent}%`}
          className="min-w-[44px] text-center font-mono text-[11px] font-medium text-slate-700"
        >
          {zoomPercent}%
        </span>
        <GlassButton
          size="sm"
          pull={false}
          onClick={() => reactFlow.zoomIn({ duration: 240 })}
          aria-label="Zoom in"
          className="h-7 w-7 px-0 text-slate-700"
        >
          <Plus className="h-3.5 w-3.5" />
        </GlassButton>
      </div>

      <GlassButton
        size="sm"
        pull={false}
        onClick={() => reactFlow.fitView({ padding: 0.16, duration: 520 })}
        aria-label="Fit canvas to screen"
        title="Fit to screen"
        className="h-9 w-9 px-0 text-slate-700"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </GlassButton>
    </div>
  );
}
