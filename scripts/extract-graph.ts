/**
 * Extracts structured MCU nodes, edges, and revealedAt metadata from cached /data/raw
 * wiki text using Gemini structured output (Zod schema).
 *
 * IMPORTANT: Always writes to /data/extracted for manual review.
 * Never writes directly to /data/graph.json.
 *
 * Usage: pnpm pipeline:extract
 */

import fs from "node:fs/promises";
import path from "node:path";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import {
  DEFAULT_MCU_RELEASES,
  GraphEdgeSchema,
  GraphNodeSchema,
  TextChunkSchema,
} from "../lib/graph/types";

const RAW_DIR = path.join(process.cwd(), "data", "raw");
const EXTRACTED_DIR = path.join(process.cwd(), "data", "extracted");

const ExtractionSchema = z.object({
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
  chunks: z.array(TextChunkSchema),
});

async function main() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error("Missing GOOGLE_GENERATIVE_AI_API_KEY in environment.");
    process.exit(1);
  }

  const google = createGoogleGenerativeAI({ apiKey });
  const modelName = process.env.CHAT_MODEL || "gemini-2.5-flash";

  await fs.mkdir(EXTRACTED_DIR, { recursive: true });
  const files = (await fs.readdir(RAW_DIR).catch(() => [])).filter((f) =>
    f.endsWith(".json")
  );

  if (files.length === 0) {
    console.log("No files found in data/raw. Run `pnpm pipeline:fetch` first.");
    return;
  }

  const releaseIds = DEFAULT_MCU_RELEASES.map((r) => `${r.id} (${r.title}, ${r.year})`).join(
    ", "
  );

  for (const file of files) {
    const raw = JSON.parse(await fs.readFile(path.join(RAW_DIR, file), "utf8")) as {
      title: string;
      sourceUrl: string;
      extract: string;
    };

    if (!raw.extract || raw.extract.trim().length < 50) continue;

    console.log(`Extracting graph entities from ${raw.title}...`);

    const { object } = await generateObject({
      model: google(modelName),
      schema: ExtractionSchema,
      prompt: `Extract MCU Phase 1 graph nodes, edges, and concise RAG text chunks from this Marvel Cinematic Universe Wiki excerpt.

Rules:
- Use stable slug IDs: char:<slug>, film:<slug>, event:<slug>, artifact:<slug>, team:<slug>, location:<slug>.
- Valid firstAppearance and revealedAt IDs: ${releaseIds}
- Every edge MUST include revealedAt and concise evidence.
- Set sourceUrl to "${raw.sourceUrl}" and sourceLicense to "CC BY-SA 3.0".
- Do NOT invent facts outside the text.

Page title: ${raw.title}
Text:
${raw.extract.slice(0, 12000)}`,
    });

    const outPath = path.join(EXTRACTED_DIR, file);
    await fs.writeFile(outPath, JSON.stringify(object, null, 2), "utf8");
    console.log(
      `  -> Saved ${object.nodes.length} nodes, ${object.edges.length} edges to data/extracted/${file} (review before merging!)`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
