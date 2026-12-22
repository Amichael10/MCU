/**
 * Fetches Marvel Studios screenplay PDF links from
 * https://bulletproofscreenwriting.tv/marvel-studios-screenplays-download/
 * and matches them to titles in data/dossiers.json.
 *
 * Usage: node --dns-result-order=ipv4first scripts/fetch-screenplays.mjs
 */

import fs from "node:fs";
import path from "node:path";

const DOSSIERS_PATH = path.join(process.cwd(), "data", "dossiers.json");
const SOURCE_URL = "https://bulletproofscreenwriting.tv/marvel-studios-screenplays-download/";

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function main() {
  const res = await fetch(SOURCE_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${SOURCE_URL}`);
  }
  const html = await res.text();

  // Extract all links pointing to PDFs or screenplay downloads
  const pdfLinks = [];
  const re = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const href = m[1];
    const text = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (/\.pdf(\?|$)/i.test(href) || /screenplay|script/i.test(href)) {
      pdfLinks.push({ href, text });
    }
  }

  console.log(`Found ${pdfLinks.length} screenplay/PDF links on bulletproofscreenwriting.tv`);
  for (const l of pdfLinks.slice(0, 40)) {
    console.log(`  - ${l.text || "(no text)"} => ${l.href}`);
  }

  const dossiers = JSON.parse(fs.readFileSync(DOSSIERS_PATH, "utf8"));
  let matched = 0;

  for (const dossier of Object.values(dossiers)) {
    const targetNorm = normalize(dossier.title);
    const hit = pdfLinks.find((l) => {
      const linkNorm = normalize(`${l.text} ${decodeURIComponent(l.href.split("/").pop() || "")}`);
      // Exact or strong substring match
      if (linkNorm.includes(targetNorm)) return true;
      // Handle e.g. "Avengers Endgame" vs "Avengers: Endgame"
      const shortTitle = targetNorm.replace(/^the /, "");
      return shortTitle.length >= 6 && linkNorm.includes(shortTitle);
    });

    if (hit) {
      dossier.screenplayUrl = hit.href;
      dossier.screenplaySource = SOURCE_URL;
      matched += 1;
    }
  }

  fs.writeFileSync(DOSSIERS_PATH, JSON.stringify(dossiers, null, 2), "utf8");
  console.log(`Matched ${matched} MCU titles with screenplay PDF links in data/dossiers.json.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
