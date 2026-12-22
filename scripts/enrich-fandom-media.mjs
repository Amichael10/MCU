/**
 * Enriches data/graph.json with live posters, character avatars, and extracts
 * from Marvel Cinematic Universe Wiki (marvelcinematicuniverse.fandom.com)
 * with fallback to Marvel Database (marvel.fandom.com) via the MediaWiki API.
 *
 * Attribution: CC BY-SA 3.0
 * Usage: node --dns-result-order=ipv4first scripts/enrich-fandom-media.mjs
 */

import fs from "node:fs";
import path from "node:path";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");
const MCU_API = "https://marvelcinematicuniverse.fandom.com/api.php";
const MARVEL_DB_API = "https://marvel.fandom.com/api.php";

function extractSlug(sourceUrl) {
  const idx = sourceUrl.indexOf("/wiki/");
  if (idx === -1) return null;
  return decodeURIComponent(sourceUrl.slice(idx + 6));
}

async function fetchBatch(apiBase, titles) {
  const params = new URLSearchParams({
    action: "query",
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "500",
    redirects: "1",
    format: "json",
    titles: titles.join("|"),
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(`${apiBase}?${params.toString()}`, {
      headers: {
        "User-Agent": "MCU-Canvas-FanProject/1.0 (non-commercial; CC BY-SA 3.0)",
      },
      signal: controller.signal,
    });
    if (!res.ok) return new Map();
    const json = await res.json();

    // Build redirect + normalization map back to requested titles
    const normMap = new Map();
    for (const n of json.query?.normalized ?? []) {
      normMap.set(n.to, n.from);
    }
    const redirMap = new Map();
    for (const r of json.query?.redirects ?? []) {
      redirMap.set(r.to, r.from);
    }

    const result = new Map();
    for (const page of Object.values(json.query?.pages ?? {})) {
      const thumb = page?.thumbnail?.source;
      if (!thumb) continue;
      // Clean Fandom scaling suffix slightly if needed, keep valid static.wikia.nocookie.net URL
      const title = page.title;
      result.set(title.toLowerCase(), thumb);
      const fromRedir = redirMap.get(title);
      if (fromRedir) result.set(fromRedir.toLowerCase(), thumb);
      const fromNorm = normMap.get(fromRedir || title);
      if (fromNorm) result.set(fromNorm.toLowerCase(), thumb);
    }
    return result;
  } catch (err) {
    console.warn(`  [warn] batch failed on ${apiBase}: ${err.message}`);
    return new Map();
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const data = JSON.parse(fs.readFileSync(GRAPH_PATH, "utf8"));
  const targets = data.nodes.filter(
    (n) =>
      !n.imageUrl &&
      (n.type === "film" || n.type === "show" || n.type === "character" || n.type === "artifact")
  );

  console.log(`Enriching ${targets.length} nodes from MCU Wiki & Marvel Database...`);

  const BATCH_SIZE = 20;
  let enriched = 0;

  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const slice = targets.slice(i, i + BATCH_SIZE);
    const slugPairs = slice
      .map((n) => ({ node: n, slug: extractSlug(n.sourceUrl) }))
      .filter((x) => Boolean(x.slug));

    const titles = slugPairs.map((x) => x.slug);
    const mcuThumbs = await fetchBatch(MCU_API, titles);

    const missing = [];
    for (const { node, slug } of slugPairs) {
      const key1 = slug.replace(/_/g, " ").toLowerCase();
      const key2 = slug.toLowerCase();
      const key3 = node.label.toLowerCase();
      const hit = mcuThumbs.get(key1) || mcuThumbs.get(key2) || mcuThumbs.get(key3);
      if (hit) {
        node.imageUrl = hit;
        enriched += 1;
      } else {
        missing.push({ node, slug });
      }
    }

    // Fallback to marvel.fandom.com (Marvel Database) for any remaining items
    if (missing.length > 0) {
      const fallbackTitles = missing.map((m) => m.node.label);
      const dbThumbs = await fetchBatch(MARVEL_DB_API, fallbackTitles);
      for (const { node } of missing) {
        const hit = dbThumbs.get(node.label.toLowerCase());
        if (hit) {
          node.imageUrl = hit;
          enriched += 1;
        }
      }
    }

    console.log(`  Processed ${Math.min(i + BATCH_SIZE, targets.length)}/${targets.length} (enriched so far: ${enriched})`);
    await new Promise((r) => setTimeout(r, 400));
  }

  fs.writeFileSync(GRAPH_PATH, JSON.stringify(data, null, 2), "utf8");
  console.log(`Done! Enriched ${enriched} nodes with real posters & avatars in data/graph.json.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
