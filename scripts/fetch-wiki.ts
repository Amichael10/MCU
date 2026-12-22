/**
 * Fetches raw MCU Phase 1 wiki pages from the Marvel Cinematic Universe Wiki
 * via the MediaWiki API. Respects rate limits and caches responses in /data/raw.
 *
 * Usage: pnpm pipeline:fetch
 * Attribution: Content from Marvel Cinematic Universe Wiki is CC BY-SA 3.0.
 */

import fs from "node:fs/promises";
import path from "node:path";

const MEDIAWIKI_API = "https://marvelcinematicuniverse.fandom.com/api.php";
const RAW_DIR = path.join(process.cwd(), "data", "raw");

const PHASE_1_TITLES = [
  "Iron_Man_(film)",
  "The_Incredible_Hulk",
  "Iron_Man_2",
  "Thor_(film)",
  "Captain_America:_The_First_Avenger",
  "The_Avengers",
  "Iron_Man",
  "Captain_America",
  "Thor",
  "Hulk",
  "Black_Widow",
  "Hawkeye",
  "Nick_Fury",
  "Phil_Coulson",
  "Loki",
  "Tesseract",
  "Scepter",
  "Avengers",
  "S.H.I.E.L.D.",
  "HYDRA",
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(title: string) {
  const params = new URLSearchParams({
    action: "query",
    prop: "extracts|info",
    inprop: "url",
    explaintext: "1",
    titles: title,
    format: "json",
    redirects: "1",
  });

  const res = await fetch(`${MEDIAWIKI_API}?${params.toString()}`, {
    headers: {
      "User-Agent": "MCU-Canvas-FanProject/0.1 (non-commercial, CC BY-SA attribution)",
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${title}`);
  }

  return (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { pageid?: number; title?: string; fullurl?: string; extract?: string }
      >;
    };
  };
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  console.log(`Fetching ${PHASE_1_TITLES.length} MCU Wiki pages into ${RAW_DIR}...`);

  for (const title of PHASE_1_TITLES) {
    const safeName = title.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
    const outPath = path.join(RAW_DIR, safeName);

    try {
      await fs.access(outPath);
      console.log(`  [cached] ${title}`);
      continue;
    } catch {
      // not cached yet
    }

    try {
      const data = await fetchPage(title);
      const pages = data.query?.pages ? Object.values(data.query.pages) : [];
      const page = pages[0];
      await fs.writeFile(
        outPath,
        JSON.stringify(
          {
            requestedTitle: title,
            title: page?.title ?? title,
            sourceUrl:
              page?.fullurl ??
              `https://marvelcinematicuniverse.fandom.com/wiki/${title}`,
            sourceLicense: "CC BY-SA 3.0",
            fetchedAt: new Date().toISOString(),
            extract: page?.extract ?? "",
          },
          null,
          2
        ),
        "utf8"
      );
      console.log(`  [fetched] ${title}`);
    } catch (err) {
      console.error(`  [error] ${title}:`, err);
    }

    // Polite rate limiting (1.2s between requests)
    await sleep(1200);
  }

  console.log("Done. Next step: pnpm pipeline:extract");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
