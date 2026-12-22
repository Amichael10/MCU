"use client";

import { Filter, RotateCcw } from "lucide-react";
import {
  ALL_EDGE_TYPES,
  EDGE_TYPE_LABELS,
  type EdgeType,
} from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";

export function EdgeFilterPopover() {
  const enabledEdgeTypes = useCanvasStore((s) => s.enabledEdgeTypes);
  const toggleEdgeType = useCanvasStore((s) => s.toggleEdgeType);
  const resetEdgeTypes = useCanvasStore((s) => s.resetEdgeTypes);

  const isFiltered = enabledEdgeTypes.length < ALL_EDGE_TYPES.length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 border-border/70 bg-card/85 text-xs backdrop-blur-md"
          aria-label="Filter relationship edges"
        >
          <Filter className="h-3.5 w-3.5" />
          <span>Edges</span>
          {isFiltered && (
            <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[10px]">
              {enabledEdgeTypes.length}/{ALL_EDGE_TYPES.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold">Relationship Types</span>
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-1.5 text-[11px]"
              onClick={resetEdgeTypes}
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          )}
        </div>
        <div className="space-y-2">
          {ALL_EDGE_TYPES.map((type: EdgeType) => {
            const checked = enabledEdgeTypes.includes(type);
            return (
              <label
                key={type}
                className="flex cursor-pointer items-center justify-between text-xs text-muted-foreground hover:text-foreground"
              >
                <span>{EDGE_TYPE_LABELS[type]}</span>
                <Switch
                  checked={checked}
                  onCheckedChange={() => toggleEdgeType(type)}
                  aria-label={`Toggle ${EDGE_TYPE_LABELS[type]} edges`}
                />
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
