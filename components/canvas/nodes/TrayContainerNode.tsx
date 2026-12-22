"use client";

import { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { X } from "lucide-react";
import { useCanvasStore } from "@/lib/store/canvas-store";

export interface TrayContainerData extends Record<string, unknown> {
  filmId: string;
  title: string;
  width: number;
  height: number;
}

export type TrayContainerFlowNode = Node<TrayContainerData, "tray">;

function TrayContainerComponent({ data }: NodeProps<TrayContainerFlowNode>) {
  const toggleFilmTray = useCanvasStore((s) => s.toggleFilmTray);

  return (
    <div
      style={{ width: data.width, height: data.height }}
      className="t-blur-enter pointer-events-none relative rounded-[20px] border border-[#e6e6e6] bg-[#f7f7f7]/95"
    >
      <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />
      <div className="pointer-events-auto flex items-center justify-between px-5 pt-3.5">
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#8a8984]">
          {data.title}
        </span>
        <button
          type="button"
          onClick={() => toggleFilmTray(data.filmId)}
          aria-label={`Close ${data.title}`}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#8a8984] transition-colors hover:bg-[#e6e6e6]/60 hover:text-[#141414]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export const TrayContainerNode = memo(TrayContainerComponent);
