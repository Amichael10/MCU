"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { playDialTick } from "@/lib/audio/dial-sound";
import type { GraphNode } from "@/lib/graph/types";
import { cn } from "@/lib/utils";

interface ChapterDialProps {
  films: GraphNode[];
  activeIndex: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectIndex: (index: number) => void;
  onOpenFilm: (filmId: string) => void;
}

const TICK_STEP_PX = 24;

export function ChapterDial({
  films,
  activeIndex,
  soundEnabled,
  onToggleSound,
  onSelectIndex,
  onOpenFilm,
}: ChapterDialProps) {
  const [isDragging, setIsDragging] = useState(false);

  const dragStartXRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const lastIndexRef = useRef(activeIndex);
  const wheelAccumRef = useRef(0);

  const total = films.length;
  const clampedIndex = Math.max(0, Math.min(total - 1, activeIndex));
  const activeFilm = films[clampedIndex];

  const commitIndex = useCallback(
    (nextRaw: number) => {
      const next = Math.max(0, Math.min(total - 1, nextRaw));
      if (next === lastIndexRef.current) return;

      const prevFilm = films[lastIndexRef.current];
      const nextFilm = films[next];
      const crossedPhase = Boolean(
        prevFilm && nextFilm && prevFilm.phase !== nextFilm.phase
      );

      lastIndexRef.current = next;
      if (soundEnabled) {
        playDialTick(crossedPhase);
      }
      onSelectIndex(next);
    },
    [films, total, soundEnabled, onSelectIndex]
  );

  if (total === 0 || !activeFilm) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartIndexRef.current = clampedIndex;
    lastIndexRef.current = clampedIndex;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartXRef.current;
    const deltaSteps = Math.round(-dx / TICK_STEP_PX);
    commitIndex(dragStartIndexRef.current + deltaSteps);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    wheelAccumRef.current += delta;
    if (Math.abs(wheelAccumRef.current) >= 30) {
      const step = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      lastIndexRef.current = clampedIndex;
      commitIndex(clampedIndex + step);
    }
  };

  const trackOffsetPx = -clampedIndex * TICK_STEP_PX;

  return (
    <div
      aria-label="MCU chapter dial scrubber"
      className="pointer-events-auto fixed inset-x-3 bottom-8 z-30 flex flex-col items-center rounded-2xl border border-[#e6e6e6] bg-white/94 px-3 pb-2.5 pt-2 shadow-[0_12px_32px_-12px_rgba(20,20,20,0.14)] backdrop-blur-xl md:inset-x-auto md:bottom-10 md:left-1/2 md:w-[440px] md:-translate-x-1/2 md:px-3.5 md:pb-3 md:pt-2.5"
    >
      {/* Top Readout Bar */}
      <div className="mb-2 flex w-full items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded bg-[#f3efe6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#141414]">
            {String(clampedIndex + 1).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => onOpenFilm(activeFilm.id)}
            title="Open chapter details"
            className="truncate text-[12px] font-medium text-[#09090B] transition-colors hover:text-[#E50920]"
          >
            {activeFilm.label}
          </button>
          <span className="hidden shrink-0 font-mono text-[10px] text-[#8a8984] sm:inline">
            · {activeFilm.inUniverseDate?.display ?? `P${activeFilm.phase}`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            disabled={clampedIndex <= 0}
            onClick={() => {
              lastIndexRef.current = clampedIndex;
              commitIndex(clampedIndex - 1);
            }}
            aria-label="Previous chapter"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#6f6e69] transition-colors hover:bg-[#f7f7f7] hover:text-[#141414] disabled:opacity-30"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={clampedIndex >= total - 1}
            onClick={() => {
              lastIndexRef.current = clampedIndex;
              commitIndex(clampedIndex + 1);
            }}
            aria-label="Next chapter"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#6f6e69] transition-colors hover:bg-[#f7f7f7] hover:text-[#141414] disabled:opacity-30"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleSound();
              if (!soundEnabled) playDialTick(true);
            }}
            aria-label={soundEnabled ? "Mute dial clicks" : "Enable dial clicks"}
            title={soundEnabled ? "Dial sound on" : "Dial sound muted"}
            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-md text-[#6f6e69] transition-colors hover:bg-[#f7f7f7] hover:text-[#141414]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#141414]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#aaa]" />
            )}
          </button>
        </div>
      </div>

      {/* Precision Tactile Vernier Dial Track */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={cn(
          "relative h-9 w-full select-none overflow-hidden rounded-xl border border-[#ececec] bg-[#f7f7f7] touch-none",
          isDragging ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#f7f7f7] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#f7f7f7] to-transparent" />

        <div className="pointer-events-none absolute left-1/2 top-0 z-20 flex h-full -translate-x-1/2 flex-col items-center">
          <div className="h-1.5 w-1.5 rounded-full bg-[#E50920]" />
          <div className="h-full w-[1.5px] bg-[#E50920]" />
        </div>

        <div
          style={{
            transform: `translate3d(calc(50% + ${trackOffsetPx}px), 0, 0)`,
            transition: isDragging
              ? "none"
              : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="relative flex h-full items-end"
        >
          {films.map((film, idx) => {
            const dist = Math.abs(idx - clampedIndex);
            const isPhaseStart =
              idx === 0 || films[idx - 1]?.phase !== film.phase;
            const isActive = idx === clampedIndex;
            const heightPx = isActive
              ? 22
              : dist === 1
                ? 17
                : isPhaseStart
                  ? 16
                  : 11;

            return (
              <button
                key={film.id}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  lastIndexRef.current = clampedIndex;
                  commitIndex(idx);
                }}
                aria-label={`Jump to ${film.label}`}
                style={{ left: `${idx * TICK_STEP_PX}px` }}
                className="group absolute bottom-0 flex h-full w-6 -translate-x-1/2 flex-col items-center justify-end pb-1.5 focus:outline-none"
              >
                <span
                  style={{ height: `${heightPx}px` }}
                  className={cn(
                    "w-[1.5px] rounded-full transition-all duration-200",
                    isActive
                      ? "bg-[#1d84f5]"
                      : isPhaseStart
                        ? "bg-[#6f6e69]"
                        : "bg-[#c9c8c4] group-hover:bg-[#141414]"
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
