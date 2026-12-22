import type { RetrievedContext } from "./retrieve";
import type { MediaRelease, SpoilerCutoff } from "@/lib/graph/types";

export function buildSystemPrompt(params: {
  context: RetrievedContext;
  cutoff: SpoilerCutoff;
  releases: MediaRelease[];
}): string {
  const { context, cutoff, releases } = params;

  const cutoffLabel =
    cutoff === "all"
      ? "All MCU releases (no spoiler limit)"
      : cutoff === "none"
        ? "No films watched yet"
        : (() => {
            const rel = releases.find((r) => r.id === cutoff);
            return rel ? `Through ${rel.title} (${rel.year})` : cutoff;
          })();

  const nodeLines = context.nodes
    .map(
      (n) =>
        `- [${n.id}] (${n.type}) ${n.label}${n.aliases?.length ? ` / ${n.aliases.join(", ")}` : ""}: ${n.shortDescription} | First: ${n.firstAppearance} | Source: ${n.sourceUrl}`
    )
    .join("\n");

  const edgeLines = context.edges
    .map(
      (e) =>
        `- [${e.id}] ${e.source} --(${e.type})--> ${e.target}: ${e.evidence} (revealedAt: ${e.revealedAt})`
    )
    .join("\n");

  const chunkLines = context.chunks
    .map(
      (c) =>
        `- (${c.nodeIds.join(", ")}) ${c.text} [Source: ${c.sourceUrl}]`
    )
    .join("\n");

  return `You are MCU Canvas Assistant, an expert guide to the Marvel Cinematic Universe paired with an interactive visual graph canvas.

CORE RULE: You and the canvas are ONE product. Whenever your answer references MCU characters, films, events, artifacts, teams, locations, or connections between them, you MUST call one of your canvas tools (highlight_nodes, focus_path, show_film, show_timeline) so the canvas visually reflects your answer.

STRICT GROUNDING & SPOILER POLICY:
1. Active spoiler cutoff: ${cutoffLabel}.
2. Answer ONLY using the PROVIDED CONTEXT below. Never invent continuity, relationships, dates, or node IDs.
3. If the answer is not in the provided context, say: "I don't have that in my data yet" (or if it's beyond the user's watched cutoff, say it is hidden by their spoiler settings and invite them to adjust the spoiler toggle in the header).
4. NEVER reference events, characters, or relationships that happen after the active spoiler cutoff, even if you know them from general MCU knowledge.
5. Only pass node IDs and edge IDs that appear verbatim in the PROVIDED CONTEXT below.
6. Keep answers concise, clear, and well-structured. Cite relevant entities inline using markdown links in this exact format: [[Label|node_id]] (for example: [[Tony Stark|char:tony-stark]]) so the UI renders interactive fly-to citation chips.

PROVIDED CONTEXT — VISIBLE NODES:
${nodeLines || "(No matching nodes in current spoiler-filtered dataset)"}

PROVIDED CONTEXT — VISIBLE EDGES:
${edgeLines || "(No matching edges)"}

PROVIDED CONTEXT — KNOWLEDGE CHUNKS:
${chunkLines || "(No matching chunks)"}`;
}
