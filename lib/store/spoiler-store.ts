"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SpoilerCutoff } from "@/lib/graph/types";

interface SpoilerState {
  cutoff: SpoilerCutoff;
  hasOnboarded: boolean;
  dialogOpen: boolean;
  setCutoff: (cutoff: SpoilerCutoff) => void;
  completeOnboarding: (cutoff: SpoilerCutoff) => void;
  setDialogOpen: (open: boolean) => void;
}

export const useSpoilerStore = create<SpoilerState>()(
  persist(
    (set) => ({
      cutoff: "all",
      hasOnboarded: true,
      dialogOpen: false,
      setCutoff: (cutoff) => set({ cutoff, hasOnboarded: true }),
      completeOnboarding: (cutoff) =>
        set({ cutoff, hasOnboarded: true, dialogOpen: false }),
      setDialogOpen: (dialogOpen) => set({ dialogOpen }),
    }),
    {
      name: "mcu-canvas-spoiler-v2",
      partialize: (state) => ({
        cutoff: state.cutoff,
        hasOnboarded: state.hasOnboarded,
      }),
    }
  )
);
