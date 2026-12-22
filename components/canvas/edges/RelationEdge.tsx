"use client";

import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import { EDGE_TYPE_LABELS, type EdgeType } from "@/lib/graph/types";

export interface RelationEdgeData extends Record<string, unknown> {
  relationType: EdgeType;
  label?: string;
  isHighlighted: boolean;
  isDimmed: boolean;
  variant?: "spine" | "tray" | "default";
}

export type RelationFlowEdge = Edge<RelationEdgeData, "relation">;

function RelationEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<RelationFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 16,
  });

  const isHighlighted = data?.isHighlighted ?? false;
  const isDimmed = data?.isDimmed ?? false;
  const variant = data?.variant ?? "default";
  const relationLabel =
    data?.label ||
    (isHighlighted && data?.relationType
      ? EDGE_TYPE_LABELS[data.relationType]
      : "");

  const strokeColor = isHighlighted
    ? "#141414"
    : variant === "tray"
      ? "#c4b5a0"
      : "#d4d4d4";

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: isHighlighted ? 1.8 : 1.15,
          opacity: isDimmed ? 0.1 : 1,
          strokeDasharray: isHighlighted ? "5 4" : undefined,
          transition: "opacity 280ms ease, stroke 280ms ease",
        }}
        className={isHighlighted && !isDimmed ? "mcu-edge-animated" : undefined}
      />
      {(isHighlighted || variant === "spine") && relationLabel && !isDimmed && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: "none",
            }}
            className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] text-[#8a8984]"
          >
            <span className={isHighlighted ? "font-medium text-[#141414]" : undefined}>
              {relationLabel}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const RelationEdge = memo(RelationEdgeComponent);
