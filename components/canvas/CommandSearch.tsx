"use client";

import { useEffect } from "react";
import { NODE_TYPE_META, type GraphNode } from "@/lib/graph/types";
import { useCanvasStore } from "@/lib/store/canvas-store";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

interface CommandSearchProps {
  nodes: GraphNode[];
}

export function CommandSearch({ nodes }: CommandSearchProps) {
  const open = useCanvasStore((s) => s.searchOpen);
  const setOpen = useCanvasStore((s) => s.setSearchOpen);
  const flyToNode = useCanvasStore((s) => s.flyToNode);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const grouped = nodes.reduce<Record<string, GraphNode[]>>((acc, node) => {
    const key = node.type;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(node);
    return acc;
  }, {});

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search characters, films, events, Infinity Stones..." />
      <CommandList>
        <CommandEmpty>
          No matching MCU nodes under your current spoiler cutoff.
        </CommandEmpty>
        {Object.entries(grouped).map(([type, items]) => {
          const meta = NODE_TYPE_META[type as keyof typeof NODE_TYPE_META];
          return (
            <CommandGroup key={type} heading={`${meta.label}s (${items.length})`}>
              {items.map((node) => (
                <CommandItem
                  key={node.id}
                  value={`${node.label} ${(node.aliases ?? []).join(" ")} ${node.shortDescription}`}
                  onSelect={() => {
                    flyToNode(node.id, 1.3);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <span className="truncate font-medium">{node.label}</span>
                  </div>
                  {node.inUniverseDate && (
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {node.inUniverseDate.display}
                    </Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
      </CommandList>
    </CommandDialog>
  );
}
