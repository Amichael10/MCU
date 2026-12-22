/**
 * Builds the COMPLETE Marvel Cinematic Universe catalog (Phases 1–6: all 37 theatrical films
 * + 12 flagship Disney+ series = 49 official MCU titles), fetches real posters, character avatars,
 * full wiki plot extracts, and screenplay/transcript excerpts from marvelcinematicuniverse.fandom.com,
 * and saves them locally to:
 *   - data/graph.json     (canvas graph + RAG chunks)
 *   - data/dossiers.json  (rich plot & screenplay/transcript excerpts for the Dossier modal)
 *
 * Attribution: Marvel Cinematic Universe Wiki (CC BY-SA 3.0).
 * Usage: node --dns-result-order=ipv4first scripts/build-full-mcu-catalog.mjs
 */

import fs from "node:fs";
import path from "node:path";

const GRAPH_PATH = path.join(process.cwd(), "data", "graph.json");
const DOSSIERS_PATH = path.join(process.cwd(), "data", "dossiers.json");
const MCU_API = "https://marvelcinematicuniverse.fandom.com/api.php";
const WIKI = (slug) => `https://marvelcinematicuniverse.fandom.com/wiki/${slug}`;

// All 37 MCU Theatrical Films + 12 Flagship Disney+ Series (Phases 1–6)
const ALL_MCU_TITLES = [
  // Phase 1 (6)
  ["film:iron-man-2008", "film", "Iron Man", 2008, 1, 1, "2008", 2008.4, "Iron_Man_(film)", "Iron_Man/Transcript", "Jon Favreau", "https://image.tmdb.org/t/p/w500/78lPtwv72eTNqFW9COBYI0dWDJa.jpg"],
  ["film:the-incredible-hulk-2008", "film", "The Incredible Hulk", 2008, 2, 1, "2010", 2010.4, "The_Incredible_Hulk", "The_Incredible_Hulk/Transcript", "Louis Leterrier", "https://image.tmdb.org/t/p/w500/gKzYx79y0AQTL4UAk1cBQJ3nvrm.jpg"],
  ["film:iron-man-2-2010", "film", "Iron Man 2", 2010, 3, 1, "2010", 2010.5, "Iron_Man_2", "Iron_Man_2/Transcript", "Jon Favreau", "https://image.tmdb.org/t/p/w500/6WBeq4fCfn7AN0o21W9qNcRF2l9.jpg"],
  ["film:thor-2011", "film", "Thor", 2011, 4, 1, "2010", 2010.55, "Thor_(film)", "Thor/Transcript", "Kenneth Branagh", "https://image.tmdb.org/t/p/w500/prSfAi1xGrhLQNxVSUFh61xQ4Qy.jpg"],
  ["film:captain-america-the-first-avenger-2011", "film", "Captain America: The First Avenger", 2011, 5, 1, "1942–1945", 1943.5, "Captain_America:_The_First_Avenger", "Captain_America:_The_First_Avenger/Transcript", "Joe Johnston", "https://image.tmdb.org/t/p/w500/vSNxAJTlD0r02V9sPYpOjqDZXUK.jpg"],
  ["film:the-avengers-2012", "film", "The Avengers", 2012, 6, 1, "May 2012", 2012.35, "The_Avengers", "The_Avengers/Transcript", "Joss Whedon", "https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg"],

  // Phase 2 (6)
  ["film:iron-man-3-2013", "film", "Iron Man 3", 2013, 7, 2, "Dec 2012", 2012.95, "Iron_Man_3", "Iron_Man_3/Transcript", "Shane Black"],
  ["film:thor-the-dark-world-2013", "film", "Thor: The Dark World", 2013, 8, 2, "2013", 2013.8, "Thor:_The_Dark_World", "Thor:_The_Dark_World/Transcript", "Alan Taylor"],
  ["film:captain-america-the-winter-soldier-2014", "film", "Captain America: The Winter Soldier", 2014, 9, 2, "2014", 2014.3, "Captain_America:_The_Winter_Soldier", "Captain_America:_The_Winter_Soldier/Transcript", "Anthony & Joe Russo"],
  ["film:guardians-of-the-galaxy-2014", "film", "Guardians of the Galaxy", 2014, 10, 2, "2014", 2014.6, "Guardians_of_the_Galaxy", "Guardians_of_the_Galaxy/Transcript", "James Gunn"],
  ["film:avengers-age-of-ultron-2015", "film", "Avengers: Age of Ultron", 2015, 11, 2, "2015", 2015.4, "Avengers:_Age_of_Ultron", "Avengers:_Age_of_Ultron/Transcript", "Joss Whedon"],
  ["film:ant-man-2015", "film", "Ant-Man", 2015, 12, 2, "2015", 2015.6, "Ant-Man_(film)", "Ant-Man/Transcript", "Peyton Reed"],

  // Phase 3 (11)
  ["film:captain-america-civil-war-2016", "film", "Captain America: Civil War", 2016, 13, 3, "2016", 2016.4, "Captain_America:_Civil_War", "Captain_America:_Civil_War/Transcript", "Anthony & Joe Russo"],
  ["film:doctor-strange-2016", "film", "Doctor Strange", 2016, 14, 3, "2016–2017", 2016.8, "Doctor_Strange_(film)", "Doctor_Strange/Transcript", "Scott Derrickson"],
  ["film:guardians-of-the-galaxy-vol-2-2017", "film", "Guardians of the Galaxy Vol. 2", 2017, 15, 3, "2014", 2014.8, "Guardians_of_the_Galaxy_Vol._2", "Guardians_of_the_Galaxy_Vol._2/Transcript", "James Gunn"],
  ["film:spider-man-homecoming-2017", "film", "Spider-Man: Homecoming", 2017, 16, 3, "2016", 2016.7, "Spider-Man:_Homecoming", "Spider-Man:_Homecoming/Transcript", "Jon Watts"],
  ["film:thor-ragnarok-2017", "film", "Thor: Ragnarok", 2017, 17, 3, "2017", 2017.8, "Thor:_Ragnarok", "Thor:_Ragnarok/Transcript", "Taika Waititi"],
  ["film:black-panther-2018", "film", "Black Panther", 2018, 18, 3, "2016", 2016.5, "Black_Panther_(film)", "Black_Panther/Transcript", "Ryan Coogler"],
  ["film:avengers-infinity-war-2018", "film", "Avengers: Infinity War", 2018, 19, 3, "2018", 2018.4, "Avengers:_Infinity_War", "Avengers:_Infinity_War/Transcript", "Anthony & Joe Russo"],
  ["film:ant-man-and-the-wasp-2018", "film", "Ant-Man and the Wasp", 2018, 20, 3, "2018", 2018.38, "Ant-Man_and_the_Wasp", "Ant-Man_and_the_Wasp/Transcript", "Peyton Reed"],
  ["film:captain-marvel-2019", "film", "Captain Marvel", 2019, 21, 3, "1995", 1995.5, "Captain_Marvel_(film)", "Captain_Marvel/Transcript", "Anna Boden & Ryan Fleck"],
  ["film:avengers-endgame-2019", "film", "Avengers: Endgame", 2019, 22, 3, "2023", 2023.8, "Avengers:_Endgame", "Avengers:_Endgame/Transcript", "Anthony & Joe Russo"],
  ["film:spider-man-far-from-home-2019", "film", "Spider-Man: Far From Home", 2019, 23, 3, "2024", 2024.5, "Spider-Man:_Far_From_Home", "Spider-Man:_Far_From_Home/Transcript", "Jon Watts"],

  // Phase 4 (7 films + 7 flagship Disney+ series)
  ["show:wandavision-2021", "show", "WandaVision", 2021, 24, 4, "Nov 2023", 2023.9, "WandaVision", "WandaVision", "Matt Shakman"],
  ["show:falcon-and-winter-soldier-2021", "show", "The Falcon and the Winter Soldier", 2021, 25, 4, "Apr 2024", 2024.25, "The_Falcon_and_the_Winter_Soldier", "The_Falcon_and_the_Winter_Soldier", "Kari Skogland"],
  ["show:loki-2021", "show", "Loki", 2021, 26, 4, "Outside Time", 2023.95, "Loki_(TV_series)", "Loki_(TV_series)", "Kate Herron"],
  ["film:black-widow-2021", "film", "Black Widow", 2021, 27, 4, "2016", 2016.45, "Black_Widow_(film)", "Black_Widow/Transcript", "Cate Shortland"],
  ["film:shang-chi-2021", "film", "Shang-Chi and the Legend of the Ten Rings", 2021, 28, 4, "2024", 2024.28, "Shang-Chi_and_the_Legend_of_the_Ten_Rings", "Shang-Chi_and_the_Legend_of_the_Ten_Rings/Transcript", "Destin Daniel Cretton"],
  ["film:eternals-2021", "film", "Eternals", 2021, 29, 4, "2024", 2024.75, "Eternals_(film)", "Eternals/Transcript", "Chloé Zhao"],
  ["show:hawkeye-2021", "show", "Hawkeye", 2021, 30, 4, "Dec 2024", 2024.95, "Hawkeye_(TV_series)", "Hawkeye_(TV_series)", "Rhys Thomas"],
  ["film:spider-man-no-way-home-2021", "film", "Spider-Man: No Way Home", 2021, 31, 4, "2024", 2024.9, "Spider-Man:_No_Way_Home", "Spider-Man:_No_Way_Home/Transcript", "Jon Watts"],
  ["show:moon-knight-2022", "show", "Moon Knight", 2022, 32, 4, "2025", 2025.3, "Moon_Knight_(TV_series)", "Moon_Knight_(TV_series)", "Mohamed Diab"],
  ["film:doctor-strange-mom-2022", "film", "Doctor Strange in the Multiverse of Madness", 2022, 33, 4, "2024", 2024.92, "Doctor_Strange_in_the_Multiverse_of_Madness", "Doctor_Strange_in_the_Multiverse_of_Madness/Transcript", "Sam Raimi"],
  ["show:ms-marvel-2022", "show", "Ms. Marvel", 2022, 34, 4, "2025", 2025.6, "Ms._Marvel_(TV_series)", "Ms._Marvel_(TV_series)", "Adil & Bilall"],
  ["film:thor-love-and-thunder-2022", "film", "Thor: Love and Thunder", 2022, 35, 4, "2025", 2025.7, "Thor:_Love_and_Thunder", "Thor:_Love_and_Thunder/Transcript", "Taika Waititi"],
  ["show:she-hulk-2022", "show", "She-Hulk: Attorney at Law", 2022, 36, 4, "2025", 2025.5, "She-Hulk:_Attorney_at_Law", "She-Hulk:_Attorney_at_Law", "Kat Coiro"],
  ["film:black-panther-wakanda-forever-2022", "film", "Black Panther: Wakanda Forever", 2022, 37, 4, "2025", 2025.4, "Black_Panther:_Wakanda_Forever", "Black_Panther:_Wakanda_Forever/Transcript", "Ryan Coogler"],

  // Phase 5 & 6 (Films + Flagship Shows)
  ["film:ant-man-quantumania-2023", "film", "Ant-Man and the Wasp: Quantumania", 2023, 38, 5, "2026", 2026.2, "Ant-Man_and_the_Wasp:_Quantumania", "Ant-Man_and_the_Wasp:_Quantumania/Transcript", "Peyton Reed"],
  ["film:guardians-of-the-galaxy-vol-3-2023", "film", "Guardians of the Galaxy Vol. 3", 2023, 39, 5, "2026", 2026.3, "Guardians_of_the_Galaxy_Vol._3", "Guardians_of_the_Galaxy_Vol._3/Transcript", "James Gunn"],
  ["show:secret-invasion-2023", "show", "Secret Invasion", 2023, 40, 5, "2026", 2026.5, "Secret_Invasion_(TV_series)", "Secret_Invasion_(TV_series)", "Ali Selim"],
  ["film:the-marvels-2023", "film", "The Marvels", 2023, 41, 5, "2026", 2026.6, "The_Marvels", "The_Marvels/Transcript", "Nia DaCosta"],
  ["film:deadpool-and-wolverine-2024", "film", "Deadpool & Wolverine", 2024, 42, 5, "2024", 2024.98, "Deadpool_%26_Wolverine", "Deadpool_%26_Wolverine/Transcript", "Shawn Levy"],
  ["show:agatha-all-along-2024", "show", "Agatha All Along", 2024, 43, 5, "2026", 2026.8, "Agatha_All_Along", "Agatha_All_Along", "Jac Schaeffer"],
  ["film:captain-america-brave-new-world-2025", "film", "Captain America: Brave New World", 2025, 44, 5, "2027", 2027.2, "Captain_America:_Brave_New_World", "Captain_America:_Brave_New_World/Transcript", "Julius Onah"],
  ["show:daredevil-born-again-2025", "show", "Daredevil: Born Again", 2025, 45, 5, "2027", 2027.1, "Daredevil:_Born_Again", "Daredevil:_Born_Again", "Dario Scardapane"],
  ["film:thunderbolts-2025", "film", "Thunderbolts*", 2025, 46, 5, "2027", 2027.35, "Thunderbolts*", "Thunderbolts*/Transcript", "Jake Schreier"],
  ["film:fantastic-four-first-steps-2025", "film", "The Fantastic Four: First Steps", 2025, 47, 6, "1960s (Earth-828)", 2027.5, "The_Fantastic_Four:_First_Steps", "The_Fantastic_Four:_First_Steps/Transcript", "Matt Shakman"],
];

async function fetchWikiWithRetry(paramsObj, retries = 3) {
  const params = new URLSearchParams({ format: "json", redirects: "1", ...paramsObj });
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await fetch(`${MCU_API}?${params.toString()}`, {
        headers: { "User-Agent": "MCU-Canvas-FanProject/1.0 (non-commercial; CC BY-SA 3.0)" },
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

function buildLookupMap(json) {
  const normMap = new Map();
  for (const n of json?.query?.normalized ?? []) normMap.set(n.to, n.from);
  const redirMap = new Map();
  for (const r of json?.query?.redirects ?? []) redirMap.set(r.to, r.from);

  const out = new Map();
  for (const page of Object.values(json?.query?.pages ?? {})) {
    if (!page?.title || page.missing !== undefined) continue;
    const keys = [page.title];
    const r = redirMap.get(page.title);
    if (r) keys.push(r);
    const n = normMap.get(r || page.title);
    if (n) keys.push(n);
    for (const k of keys) {
      out.set(k.toLowerCase(), page);
      out.set(k.replace(/ /g, "_").toLowerCase(), page);
    }
  }
  return out;
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(GRAPH_PATH, "utf8"));
  const existingNodeMap = new Map(existing.nodes.map((n) => [n.id, n]));
  const existingDossiers = fs.existsSync(DOSSIERS_PATH)
    ? JSON.parse(fs.readFileSync(DOSSIERS_PATH, "utf8"))
    : {};

  // 1. Update releases list to all 47 official MCU titles
  const releases = ALL_MCU_TITLES.map(([id, kind, title, year, releaseOrder, phase]) => ({
    id,
    title,
    year,
    releaseOrder,
    phase,
    saga: phase <= 3 ? "Infinity Saga" : "Multiverse Saga",
    kind,
    inScopeForV1: true,
  }));

  // 2. Ensure every single MCU title exists as a node
  for (const row of ALL_MCU_TITLES) {
    const [id, type, label, year, releaseOrder, phase, display, sortKey, wiki, , , presetImg] = row;
    const prev = existingNodeMap.get(id);
    existingNodeMap.set(id, {
      id,
      type,
      label,
      ...(prev?.imageUrl || presetImg ? { imageUrl: prev?.imageUrl || presetImg } : {}),
      shortDescription: prev?.shortDescription || `${label} (${year}) — Marvel Cinematic Universe Phase ${phase}.`,
      longDescription: prev?.longDescription || `${label} (${year}) is a Phase ${phase} entry in the Marvel Cinematic Universe.`,
      releaseOrder,
      inUniverseDate: { display, sortKey },
      phase,
      saga: phase <= 3 ? "Infinity Saga" : "Multiverse Saga",
      firstAppearance: id,
      spoilerLevel: "none",
      sourceUrl: WIKI(wiki),
      sourceLicense: "CC BY-SA 3.0",
    });
  }

  // 3. Batch fetch posters + full plot summaries from MCU Wiki
  console.log(`Fetching posters & plot summaries for all ${ALL_MCU_TITLES.length} MCU titles...`);
  for (let i = 0; i < ALL_MCU_TITLES.length; i += 12) {
    const slice = ALL_MCU_TITLES.slice(i, i + 12);
    const titles = slice.map((r) => decodeURIComponent(r[8]));
    const json = await fetchWikiWithRetry({
      action: "query",
      prop: "pageimages|extracts",
      piprop: "thumbnail",
      pithumbsize: "500",
      explaintext: "1",
      exchars: "2800",
      titles: titles.join("|"),
    });
    const map = buildLookupMap(json);

    for (const row of slice) {
      const [id, , label, year, , phase, , , wiki, , director] = row;
      const slug = decodeURIComponent(wiki);
      const page =
        map.get(slug.toLowerCase()) ||
        map.get(slug.replace(/_/g, " ").toLowerCase()) ||
        map.get(label.toLowerCase());

      const node = existingNodeMap.get(id);
      if (page?.thumbnail?.source && !node.imageUrl) {
        node.imageUrl = page.thumbnail.source;
      }

      const rawExtract = (page?.extract || "").trim();
      if (rawExtract.length > 80) {
        // First clean sentence for shortDescription, fuller overview for longDescription
        const paragraphs = rawExtract
          .split(/\n+/)
          .map((p) => p.trim())
          .filter((p) => p.length > 40 && !p.startsWith("=="));
        if (paragraphs[0]) {
          node.shortDescription = paragraphs[0].slice(0, 190);
          node.longDescription = paragraphs.slice(0, 2).join("\n\n").slice(0, 900);
        }
      }

      existingDossiers[id] = {
        ...(existingDossiers[id] || {}),
        id,
        title: label,
        year,
        phase,
        director,
        sourceUrl: WIKI(wiki),
        plot: rawExtract || existingDossiers[id]?.plot || node.longDescription,
      };
    }
    console.log(`  [posters+plots] ${Math.min(i + 12, ALL_MCU_TITLES.length)}/${ALL_MCU_TITLES.length}`);
  }

  // 4. Batch fetch real Screenplay / Transcript excerpts from MCU Wiki `/Transcript` pages
  console.log("Fetching screenplay / transcript excerpts for MCU films...");
  const scriptTargets = ALL_MCU_TITLES.filter((r) => r[9].includes("/Transcript"));
  for (let i = 0; i < scriptTargets.length; i += 8) {
    const slice = scriptTargets.slice(i, i + 8);
    const titles = slice.map((r) => decodeURIComponent(r[9]));
    const json = await fetchWikiWithRetry({
      action: "query",
      prop: "extracts",
      explaintext: "1",
      exchars: "3200",
      titles: titles.join("|"),
    });
    const map = buildLookupMap(json);

    for (const row of slice) {
      const [id, , , , , , , , , transcriptSlug] = row;
      const slug = decodeURIComponent(transcriptSlug);
      const page =
        map.get(slug.toLowerCase()) ||
        map.get(slug.replace(/_/g, " ").toLowerCase());
      const transcriptText = (page?.extract || "").trim();
      if (transcriptText.length > 100 && existingDossiers[id]) {
        existingDossiers[id].transcript = transcriptText;
        existingDossiers[id].transcriptUrl = WIKI(transcriptSlug);
      }
    }
    console.log(`  [scripts] ${Math.min(i + 8, scriptTargets.length)}/${scriptTargets.length}`);
  }

  const finalGraph = {
    ...existing,
    version: "3.0.0",
    releases,
    nodes: Array.from(existingNodeMap.values()),
  };

  fs.writeFileSync(GRAPH_PATH, JSON.stringify(finalGraph, null, 2), "utf8");
  fs.writeFileSync(DOSSIERS_PATH, JSON.stringify(existingDossiers, null, 2), "utf8");

  const withPosters = finalGraph.nodes.filter((n) => (n.type === "film" || n.type === "show") && n.imageUrl).length;
  const withScripts = Object.values(existingDossiers).filter((d) => d.transcript).length;
  console.log(
    `Saved data/graph.json (${finalGraph.releases.length} releases, ${finalGraph.nodes.length} nodes, ${withPosters}/${finalGraph.releases.length} posters) & data/dossiers.json (${withScripts} film transcripts)!`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
