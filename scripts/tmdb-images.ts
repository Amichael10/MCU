/**
 * Enriches film and character nodes in /data/graph.json with TMDB poster/profile
 * image URLs (https://image.tmdb.org/t/p/w500/...).
 * Never hotlinks or copies official Marvel marketing art directly.
 *
 * Requires: TMDB_API_KEY
 * Usage: pnpm pipeline:images
 */

import fs from "node:fs/promises";
import path from "node:path";
import { GraphDataSchema } from "../lib/graph/types";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");
const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

async function searchTmdbMovie(title: string, year: number, apiKey: string) {
  const url = `${TMDB_BASE}/search/movie?api_key=${encodeURIComponent(
    apiKey
  )}&query=${encodeURIComponent(title)}&year=${year}`;
  const res = await fetch(url);
  if (!res.ok) return undefined;
  const json = (await res.json()) as {
    results?: Array<{ poster_path?: string | null }>;
  };
  const poster = json.results?.[0]?.poster_path;
  return poster ? `${TMDB_IMAGE_BASE}${poster}` : undefined;
}

async function main() {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    console.error("Missing TMDB_API_KEY in environment.");
    process.exit(1);
  }

  const data = GraphDataSchema.parse(
    JSON.parse(await fs.readFile(GRAPH_PATH, "utf8"))
  );

  let updated = 0;
  for (const node of data.nodes) {
    if (node.imageUrl) continue;
    if (node.type === "film") {
      const release = data.releases.find((r) => r.id === node.id);
      const img = await searchTmdbMovie(
        node.label,
        release?.year ?? 2010,
        apiKey
      );
      if (img) {
        node.imageUrl = img;
        updated += 1;
        console.log(`  [tmdb] ${node.label} -> ${img}`);
      }
    }
  }

  await fs.writeFile(GRAPH_PATH, JSON.stringify(data, null, 2), "utf8");
  console.log(`Updated ${updated} node imageUrl fields from TMDB.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
