"use client";

import { Compass } from "lucide-react";

const STARTERS = [
  "How are Tony Stark and Nick Fury connected?",
  "Trace the Tesseract's path through Phase 1",
  "Show me The Avengers film view and who fought in New York",
  "How did Thanos get the Soul Stone?",
];

interface StarterQuestionsProps {
  onSelect: (question: string) => void;
}

export function StarterQuestions({ onSelect }: StarterQuestionsProps) {
  return (
    <div className="space-y-2.5 px-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <Compass className="h-3.5 w-3.5 text-sky-400" />
        <span>Try asking the canvas</span>
      </div>
      <div className="grid gap-1.5">
        {STARTERS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSelect(q)}
            className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-left text-xs text-foreground/90 transition-all hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
