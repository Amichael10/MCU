"use client";

import { memo, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ArrowDownRight,
  Film,
  Flame,
  Gem,
  MapPin,
  Shield,
  X,
} from "lucide-react";
import { NODE_TYPE_META, type GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { cn } from "@/lib/utils";

export interface EntityNodeData extends Record<string, unknown> {
  entity: GraphNode;
  lod: "low" | "mid" | "high";
  isHighlighted: boolean;
  isDimmed: boolean;
  isSelected: boolean;
  sequenceIndex: number;
  trayCount?: number;
  trayExpanded?: boolean;
  showTrayPill?: boolean;
}

export type EntityFlowNode = Node<EntityNodeData, "entity">;

function getInitials(label: string): string {
  const parts = label.replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

function EntityNodeComponent({ data }: NodeProps<EntityFlowNode>) {
  const {
    entity,
    lod,
    isHighlighted,
    isDimmed,
    isSelected,
    sequenceIndex,
    trayCount = 0,
    trayExpanded = false,
    showTrayPill = false,
  } = data;

  const toggleFilmTray = useCanvasStore((s) => s.toggleFilmTray);
  const [imgFailed, setImgFailed] = useState(false);

  const meta = NODE_TYPE_META[entity.type];
  const transitionDelay = isHighlighted
    ? `${Math.min(sequenceIndex * 70, 480)}ms`
    : "0ms";

  // 1. ARCHIVAL EDITORIAL POSTER CARD (inspired by adenekan.me's calm paper craft)
  if (entity.type === "film" || entity.type === "show") {
    const orderNum = entity.releaseOrder
      ? String(entity.releaseOrder).padStart(2, "0")
      : "—";

    return (
      <div
        style={{ transitionDelay }}
        className={cn(
          "group flex w-[224px] flex-col items-start transition-all duration-300",
          isDimmed && "opacity-15 saturate-50"
        )}
      >
        <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-transparent" />
        <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-transparent" />
        <Handle type="target" position={Position.Top} id="top" className="!h-2 !w-2 !border-0 !bg-transparent" />
        <Handle type="source" position={Position.Bottom} id="bottom" className="!h-2 !w-2 !border-0 !bg-transparent" />

        {/* Quiet Archival Header ABOVE Poster */}
        <div className="mb-2 w-full">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#8a8984]">
            <span>{orderNum} · P{entity.phase}</span>
            <span>{entity.inUniverseDate?.display ?? "MCU"}</span>
          </div>
          <p className="mt-0.5 truncate text-[13.5px] font-medium tracking-tight text-[#141414]">
            {entity.label}
          </p>
        </div>

        {/* Crisp 2:3 Architectural Poster Frame */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`Film: ${entity.label}`}
          style={{
            borderColor:
              isHighlighted || isSelected ? "#141414" : "#e6e6e6",
            boxShadow: isHighlighted
              ? "0 0 0 2px #141414, 0 20px 40px -14px rgba(20,20,20,0.22)"
              : isSelected
                ? "0 0 0 1px #141414, 0 16px 32px -14px rgba(20,20,20,0.18)"
                : "0 10px 28px -14px rgba(20, 20, 20, 0.14)",
          }}
          className={cn(
            "relative h-[328px] w-[224px] overflow-hidden rounded-[14px] border bg-[#f7f7f7] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-[#cfcfcf] group-hover:shadow-[0_18px_36px_-14px_rgba(20,20,20,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]",
            isHighlighted && "scale-[1.02]"
          )}
        >
          {entity.imageUrl && !imgFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={entity.imageUrl}
              alt={`${entity.label} poster`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-[#f7f7f7] p-5">
              <Film className="h-4 w-4 text-[#8a8984]" />
              <p className="font-display text-2xl leading-tight text-[#141414]">
                {entity.label}
              </p>
            </div>
          )}
        </div>

        {/* Quiet Editorial Cast Trigger BELOW Poster */}
        {showTrayPill && trayCount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFilmTray(entity.id);
            }}
            aria-label={
              trayExpanded
                ? `Hide ${entity.label} cast`
                : `Show ${entity.label} cast`
            }
            className={cn(
              "mt-2.5 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]",
              trayExpanded
                ? "bg-[#141414] font-medium text-white"
                : "text-[#6f6e69] hover:bg-[#f7f7f7] hover:text-[#141414]"
            )}
          >
            <span>
              {trayExpanded ? "Close cast" : `Cast & lore (${trayCount})`}
            </span>
            {trayExpanded ? (
              <X className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3 opacity-70" />
            )}
          </button>
        )}
      </div>
    );
  }

  // 2. LOW-ZOOM LOD for dense Network view
  if (lod === "low") {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`${meta.label}: ${entity.label}`}
        style={{
          transitionDelay,
          borderColor: isHighlighted || isSelected ? "#141414" : "#e6e6e6",
        }}
        className={cn(
          "flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] shadow-xs transition-all duration-300",
          isDimmed && "opacity-15",
          isHighlighted && "scale-110 shadow-sm"
        )}
      >
        <Handle type="target" position={Position.Top} className="opacity-0" />
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: meta.hex }}
        />
        <span className="max-w-[120px] truncate">{entity.label}</span>
        <Handle type="source" position={Position.Bottom} className="opacity-0" />
      </div>
    );
  }

  // 3. EDITORIAL CHARACTER AVATAR CARD
  if (entity.type === "character") {
    const subtitle = entity.aliases?.[0] || "Character";

    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`Character: ${entity.label}`}
        style={{
          transitionDelay,
          borderColor: isHighlighted || isSelected ? "#141414" : "#e6e6e6",
        }}
        className={cn(
          "group flex w-[196px] items-center gap-3 rounded-xl border bg-white px-3 py-2.5 shadow-[0_2px_10px_-4px_rgba(20,20,20,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfcfcf] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]",
          isDimmed && "opacity-15 saturate-50",
          isHighlighted && "scale-[1.03] ring-1 ring-[#141414]"
        )}
      >
        <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />
        <Handle type="source" position={Position.Bottom} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />

        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#e6e6e6] bg-[#f7f7f7]">
          {entity.imageUrl && !imgFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={entity.imageUrl}
              alt={entity.label}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <span className="font-mono text-[11px] font-medium text-[#6f6e69]">
              {getInitials(entity.label)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium leading-tight text-[#141414]">
            {entity.label}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#8a8984]">
            {subtitle}
          </p>
        </div>
      </div>
    );
  }

  // 4. EDITORIAL EVENT CARD
  if (entity.type === "event") {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`Event: ${entity.label}`}
        style={{
          transitionDelay,
          borderColor: isHighlighted || isSelected ? "#141414" : "#e6e6e6",
        }}
        className={cn(
          "relative w-[196px] rounded-xl border bg-white px-3.5 py-2.5 shadow-[0_2px_10px_-4px_rgba(20,20,20,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfcfcf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]",
          isDimmed && "opacity-15",
          isHighlighted && "scale-[1.03] ring-1 ring-[#141414]"
        )}
      >
        <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />
        <Handle type="source" position={Position.Bottom} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />
        <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
          <span className="flex items-center gap-1 text-[#cb3837]">
            <Flame className="h-3 w-3" />
            Event
          </span>
          {entity.inUniverseDate && <span>{entity.inUniverseDate.display}</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-[12px] font-medium leading-snug text-[#141414]">
          {entity.label}
        </p>
      </div>
    );
  }

  // 5. ARTIFACT / TEAM / LOCATION CARD
  const Icon =
    entity.type === "artifact"
      ? Gem
      : entity.type === "team"
        ? Shield
        : MapPin;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${meta.label}: ${entity.label}`}
      style={{
        transitionDelay,
        borderColor: isHighlighted || isSelected ? "#141414" : "#e6e6e6",
      }}
      className={cn(
        "group flex w-[196px] items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 shadow-[0_2px_10px_-4px_rgba(20,20,20,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfcfcf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]",
        isDimmed && "opacity-15 saturate-50",
        isHighlighted && "scale-[1.03] ring-1 ring-[#141414]"
      )}
    >
      <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />
      <Handle type="source" position={Position.Bottom} className="!h-1.5 !w-1.5 !border-0 !bg-transparent" />

      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e6e6e6] bg-[#f7f7f7] text-[#6f6e69]">
        {entity.imageUrl && !imgFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={entity.imageUrl}
            alt={entity.label}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Icon className="h-4 w-4" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8984]">
          {meta.label}
        </p>
        <p className="truncate text-[12px] font-medium leading-tight text-[#141414]">
          {entity.label}
        </p>
      </div>
    </div>
  );
}

export const EntityNode = memo(EntityNodeComponent);
