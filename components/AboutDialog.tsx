"use client";

import { Info } from "lucide-react";
import { MarvelAtlasLogo } from "@/components/MarvelAtlasLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AboutDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          aria-label="About Marvel Atlas"
        >
          <Info className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-border/80 bg-card/98">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg">
            <MarvelAtlasLogo size="sm" variant="light" />
          </DialogTitle>
          <DialogDescription className="text-xs">
            Explore the Marvel Universe. Characters. Stories. Timelines —
            paired with a spoiler-safe AI guide.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
            <strong>Unofficial fan project.</strong> Not affiliated with,
            endorsed by, or sponsored by Marvel Studios, Marvel Entertainment, or
            The Walt Disney Company. Free and strictly non-commercial.
          </div>
          <p>
            <strong className="text-foreground">Data Attribution:</strong>{" "}
            Lore descriptions and relationship summaries are derived from the{" "}
            <a
              href="https://marvelcinematicuniverse.fandom.com/wiki/Marvel_Cinematic_Universe_Wiki"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:underline"
            >
              Marvel Cinematic Universe Wiki
            </a>{" "}
            under{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:underline"
            >
              CC BY-SA 3.0
            </a>
            . Derived graph datasets are likewise shared under CC BY-SA 3.0.
            Optional poster/portrait images are fetched exclusively via the TMDB
            API.
          </p>
          <p>
            <strong className="text-foreground">Keyboard Shortcuts:</strong>{" "}
            Press <code className="rounded bg-muted px-1 py-0.5">⌘K</code> /{" "}
            <code className="rounded bg-muted px-1 py-0.5">Ctrl+K</code> to
            search nodes and fly the camera directly to them.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
