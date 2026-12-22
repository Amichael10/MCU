/**
 * Enriches data/dossiers.json with full Plot breakdowns, iconic Script Dialogue / Quotes,
 * and Production Credits (Director, Writers, Runtime, Release Date) for all 47 MCU titles
 * by parsing MediaWiki wikitext from marvelcinematicuniverse.fandom.com.
 *
 * Attribution: Marvel Cinematic Universe Wiki (CC BY-SA 3.0).
 * Usage: node --dns-result-order=ipv4first scripts/enrich-dossiers.mjs
 */

import fs from "node:fs";
import path from "node:path";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");
const DOSSIERS_PATH = path.join(process.cwd(), "data", "dossiers.json");
const MCU_API = "https://marvelcinematicuniverse.fandom.com/api.php";

function cleanWikiText(text) {
  return text
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/'''?/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractInfoboxField(wikitext, fieldNames) {
  for (const name of fieldNames) {
    const re = new RegExp(`\\|\\s*${name}\\s*=\\s*([^\\n|]+)`, "i");
    const m = wikitext.match(re);
    if (m?.[1]) {
      const cleaned = cleanWikiText(m[1]).replace(/\s+/g, " ").trim();
      if (cleaned.length > 1) return cleaned;
    }
  }
  return undefined;
}

function extractSection(wikitext, headingNames) {
  for (const heading of headingNames) {
    const re = new RegExp(
      `==\\s*${heading}\\s*==\\s*\\n([\\s\\S]*?)(?=\\n==[^=]|$)`,
      "i"
    );
    const m = wikitext.match(re);
    if (m?.[1]) {
      const cleaned = cleanWikiText(m[1]);
      if (cleaned.length > 80) return cleaned.slice(0, 4500);
    }
  }
  return undefined;
}

function extractQuotes(wikitext) {
  const quotes = [];
  const re = /\{\{(?:Quote|Dialogue)\s*\|([\s\S]*?)\}\}/gi;
  let match;
  while ((match = re.exec(wikitext)) !== null && quotes.length < 8) {
    const body = match[1];
    const parts = body
      .split("|")
      .map((p) => p.replace(/^[a-z0-9_]+\s*=/i, "").trim())
      .map((p) => cleanWikiText(p))
      .filter((p) => p.length > 12 && !/^src|source|ref/i.test(p));
    if (parts.length > 0) {
      const line = parts[0];
      const speaker = parts[1] && parts[1].length < 60 ? parts[1] : undefined;
      if (line && line.length > 15) {
        quotes.push({ line: line.slice(0, 420), ...(speaker ? { speaker } : {}) });
      }
    }
  }
  return quotes;
}

async function fetchWikitextBatch(titles) {
  const params = new URLSearchParams({
    action: "query",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    redirects: "1",
    format: "json",
    titles: titles.join("|"),
  });

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);
    try {
      const res = await fetch(`${MCU_API}?${params.toString()}`, {
        headers: { "User-Agent": "MCU-Canvas-FanProject/1.0 (CC BY-SA 3.0)" },
        signal: controller.signal,
      });
      if (res.ok) return await res.json();
    } catch {
      // retry
    } finally {
      clearTimeout(timer);
    }
    await new Promise((r) => setTimeout(r, 1200 * attempt));
  }
  return null;
}

async function main() {
  const graph = JSON.parse(fs.readFileSync(GRAPH_PATH, "utf8"));
  const dossiers = JSON.parse(fs.readFileSync(DOSSIERS_PATH, "utf8"));
  const mediaNodes = graph.nodes.filter((n) => n.type === "film" || n.type === "show");

  console.log(`Parsing full plots, script quotes & credits for ${mediaNodes.length} MCU titles...`);

  let quotesCount = 0;
  let plotsCount = 0;

  for (let i = 0; i < mediaNodes.length; i += 8) {
    const slice = mediaNodes.slice(i, i + 8);
    const slugPairs = slice.map((n) => ({
      node: n,
      slug: decodeURIComponent(n.sourceUrl.split("/wiki/")[1] || n.label),
    }));

    const json = await fetchWikitextBatch(slugPairs.map((x) => x.slug));
    const normMap = new Map();
    for (const n of json?.query?.normalized ?? []) normMap.set(n.to, n.from);
    const redirMap = new Map();
    for (const r of json?.query?.redirects ?? []) redirMap.set(r.to, r.from);

    const pageMap = new Map();
    for (const page of Object.values(json?.query?.pages ?? {})) {
      const wt = page?.revisions?.[0]?.slots?.main?.["*"];
      if (!wt) continue;
      const keys = [page.title];
      const r = redirMap.get(page.title);
      if (r) keys.push(r);
      const n = normMap.get(r || page.title);
      if (n) keys.push(n);
      for (const k of keys) {
        pageMap.set(k.toLowerCase(), wt);
        pageMap.set(k.replace(/ /g, "_").toLowerCase(), wt);
      }
    }

    for (const { node, slug } of slugPairs) {
      const wt =
        pageMap.get(slug.toLowerCase()) ||
        pageMap.get(slug.replace(/_/g, " ").toLowerCase()) ||
        pageMap.get(node.label.toLowerCase());
      if (!wt) continue;

      const plot = extractSection(wt, ["Plot", "Synopsis", "Summary"]);
      const quotes = extractQuotes(wt);
      const writers = extractInfoboxField(wt, ["writer", "writers", "creator"]);
      const runtime = extractInfoboxField(wt, ["runtime", "running_time"]);
      const releaseDate = extractInfoboxField(wt, ["release", "release_date", "first_aired"]);
      const tagline = extractInfoboxField(wt, ["tagline"]);

      dossiers[node.id] = {
        ...(dossiers[node.id] || { id: node.id, title: node.label }),
        ...(plot ? { plot } : {}),
        ...(quotes.length > 0 ? { quotes } : {}),
        ...(writers ? { writers } : {}),
        ...(runtime ? { runtime } : {}),
        ...(releaseDate ? { releaseDate } : {}),
        ...(tagline ? { tagline } : {}),
      };

      if (plot) plotsCount += 1;
      if (quotes.length > 0) quotesCount += 1;
    }

    console.log(`  [wikitext] ${Math.min(i + 8, mediaNodes.length)}/${mediaNodes.length}`);
  }

  fs.writeFileSync(DOSSIERS_PATH, JSON.stringify(dossiers, null, 2), "utf8");
  console.log(`Done! Saved ${plotsCount} full plots and ${quotesCount} script quote collections into data/dossiers.json.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
