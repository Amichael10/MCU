"use client";

interface FormattedPlotProps {
  text: string;
}

type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string };

/**
 * Cleans MediaWiki artifacts (image captions like `|[[...]]`, stray brackets,
 * single-newline breaks) and formats the plot into crisp editorial sections & paragraphs.
 */
function parsePlotBlocks(raw: string): Block[] {
  const lines = raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: Block[] = [];

  for (const line of lines) {
    // Skip wiki image caption/table fragments like `|[[Odin's throne]]` or `File:...`
    if (
      /^\|/.test(line) ||
      /^File:/i.test(line) ||
      /^Image:/i.test(line) ||
      /^thumb\|/i.test(line)
    ) {
      continue;
    }

    // Detect MediaWiki subheadings (`=== Heading ===` or `== Heading ==`)
    const headingMatch = line.match(/^={2,4}\s*(.+?)\s*={2,4}$/);
    if (headingMatch?.[1]) {
      const cleanHeading = headingMatch[1].replace(/\[\[|\]\]/g, "").trim();
      if (cleanHeading.length > 0) {
        blocks.push({ kind: "heading", text: cleanHeading });
      }
      continue;
    }

    // Clean any residual wiki syntax inside prose
    const cleaned = line
      .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
      .replace(/\[\[|\]\]/g, "")
      .replace(/\{\{[^{}]*\}\}/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (cleaned.length < 18) continue;
    blocks.push({ kind: "paragraph", text: cleaned });
  }

  return blocks;
}

export function FormattedPlot({ text }: FormattedPlotProps) {
  const blocks = parsePlotBlocks(text);

  if (blocks.length === 0) {
    return (
      <p className="text-[13.5px] leading-relaxed text-[#6f6e69]">{text}</p>
    );
  }

  const firstParagraphIdx = blocks.findIndex((b) => b.kind === "paragraph");

  return (
    <div className="max-w-[64ch] space-y-4">
      {blocks.map((block, idx) => {
        if (block.kind === "heading") {
          return (
            <h3
              key={idx}
              className="border-t border-[#e6e6e6] pt-4 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8a8984] first:border-t-0 first:pt-0"
            >
              {block.text}
            </h3>
          );
        }

        const isLead = idx === firstParagraphIdx;

        return (
          <p
            key={idx}
            className={
              isLead
                ? "text-[14.5px] leading-[1.75] text-[#141414]"
                : "text-[13.5px] leading-[1.78] text-[#3f3e3b]"
            }
          >
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
