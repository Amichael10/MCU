import { describe, expect, it } from "vitest";
import {
  detectHiddenSpoilerMention,
  filterGraphBySpoiler,
} from "../filter-by-spoiler";
import { findShortestPath } from "../paths";
import { DEFAULT_MCU_RELEASES, type GraphData } from "../types";

const sampleData: GraphData = {
  version: "1.0.0",
  attribution: "Test CC BY-SA 3.0",
  releases: DEFAULT_MCU_RELEASES,
  nodes: [
    {
      id: "film:iron-man-2008",
      type: "film",
      label: "Iron Man",
      shortDescription: "Tony Stark builds the Mark I armor.",
      longDescription: "Tony Stark builds the Mark I armor and becomes Iron Man.",
      releaseOrder: 1,
      inUniverseDate: { display: "2008", sortKey: 2008 },
      phase: 1,
      saga: "Infinity Saga",
      firstAppearance: "film:iron-man-2008",
      spoilerLevel: "none",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Iron_Man_(film)",
      sourceLicense: "CC BY-SA 3.0",
    },
    {
      id: "char:tony-stark",
      type: "character",
      label: "Tony Stark",
      aliases: ["Iron Man"],
      shortDescription: "Billionaire inventor and armored superhero.",
      longDescription: "Anthony Edward Stark is a billionaire industrialist.",
      phase: 1,
      saga: "Infinity Saga",
      firstAppearance: "film:iron-man-2008",
      spoilerLevel: "none",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Iron_Man",
      sourceLicense: "CC BY-SA 3.0",
    },
    {
      id: "char:nick-fury",
      type: "character",
      label: "Nick Fury",
      shortDescription: "Director of S.H.I.E.L.D.",
      longDescription: "Nicholas Joseph Fury leads S.H.I.E.L.D. and forms the Avengers.",
      phase: 1,
      saga: "Infinity Saga",
      firstAppearance: "film:iron-man-2008",
      spoilerLevel: "post-credit",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Nick_Fury",
      sourceLicense: "CC BY-SA 3.0",
    },
    {
      id: "char:thanos",
      type: "character",
      label: "Thanos",
      shortDescription: "Mad Titan revealed in The Avengers post-credits.",
      longDescription: "Thanos is a Titan warlord who orchestrated the Chitauri invasion.",
      phase: 1,
      saga: "Infinity Saga",
      firstAppearance: "film:the-avengers-2012",
      spoilerLevel: "post-credit",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Thanos",
      sourceLicense: "CC BY-SA 3.0",
    },
    {
      id: "artifact:soul-stone",
      type: "artifact",
      label: "Soul Stone",
      shortDescription: "One of the six Infinity Stones, hidden on Vormir.",
      longDescription: "The Soul Stone demands a sacrifice on Vormir.",
      phase: 3,
      saga: "Infinity Saga",
      firstAppearance: "film:avengers-infinity-war-2018",
      spoilerLevel: "major",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Soul_Stone",
      sourceLicense: "CC BY-SA 3.0",
    },
  ],
  edges: [
    {
      id: "edge:tony-fury-ally",
      source: "char:tony-stark",
      target: "char:nick-fury",
      type: "allied_with",
      evidence: "Nick Fury recruits Tony Stark for the Avengers Initiative.",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Iron_Man_(film)",
      revealedAt: "film:iron-man-2008",
    },
    {
      id: "edge:thanos-soul-stone",
      source: "char:thanos",
      target: "artifact:soul-stone",
      type: "wielded",
      evidence: "Thanos sacrificed Gamora on Vormir to obtain the Soul Stone.",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Soul_Stone",
      revealedAt: "film:avengers-infinity-war-2018",
    },
  ],
  chunks: [
    {
      id: "chunk:tony-fury",
      nodeIds: ["char:tony-stark", "char:nick-fury"],
      text: "Nick Fury visits Tony Stark in Malibu to introduce the Avengers Initiative.",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Iron_Man_(film)",
      revealedAt: "film:iron-man-2008",
    },
    {
      id: "chunk:thanos-soul",
      nodeIds: ["char:thanos", "artifact:soul-stone"],
      text: "Thanos obtained the Soul Stone on Vormir by sacrificing Gamora.",
      sourceUrl: "https://marvelcinematicuniverse.fandom.com/wiki/Soul_Stone",
      revealedAt: "film:avengers-infinity-war-2018",
    },
  ],
};

describe("filterGraphBySpoiler", () => {
  it("hides Phase 3 Soul Stone and its edges/chunks when cutoff is end of Phase 1", () => {
    const filtered = filterGraphBySpoiler(sampleData, "film:the-avengers-2012");

    expect(filtered.nodeMap.has("char:tony-stark")).toBe(true);
    expect(filtered.nodeMap.has("char:thanos")).toBe(true);
    expect(filtered.nodeMap.has("artifact:soul-stone")).toBe(false);
    expect(filtered.hiddenNodeIds.has("artifact:soul-stone")).toBe(true);

    expect(filtered.edges.map((e) => e.id)).toEqual(["edge:tony-fury-ally"]);
    expect(filtered.chunks.map((c) => c.id)).toEqual(["chunk:tony-fury"]);
  });

  it("hides Thanos when cutoff is Iron Man (2008)", () => {
    const filtered = filterGraphBySpoiler(sampleData, "film:iron-man-2008");

    expect(filtered.nodeMap.has("char:tony-stark")).toBe(true);
    expect(filtered.nodeMap.has("char:nick-fury")).toBe(true);
    expect(filtered.nodeMap.has("char:thanos")).toBe(false);
    expect(filtered.nodeMap.has("artifact:soul-stone")).toBe(false);
  });

  it("shows everything when cutoff is 'all'", () => {
    const filtered = filterGraphBySpoiler(sampleData, "all");

    expect(filtered.nodes).toHaveLength(sampleData.nodes.length);
    expect(filtered.edges).toHaveLength(sampleData.edges.length);
    expect(filtered.chunks).toHaveLength(sampleData.chunks.length);
  });

  it("hides everything when cutoff is 'none'", () => {
    const filtered = filterGraphBySpoiler(sampleData, "none");

    expect(filtered.nodes).toHaveLength(0);
    expect(filtered.edges).toHaveLength(0);
    expect(filtered.chunks).toHaveLength(0);
  });

  it("detects spoiler-gated Soul Stone question at Phase 1 cutoff", () => {
    const filtered = filterGraphBySpoiler(sampleData, "film:the-avengers-2012");
    const check = detectHiddenSpoilerMention(
      "How did Thanos get the Soul Stone?",
      filtered,
      sampleData
    );
    expect(check.mentionsHidden).toBe(true);
    expect(check.matchedTerms).toContain("Soul Stone");
  });
});

describe("findShortestPath", () => {
  it("finds direct path between Tony Stark and Nick Fury", () => {
    const filtered = filterGraphBySpoiler(sampleData, "film:the-avengers-2012");
    const path = findShortestPath(
      "char:tony-stark",
      "char:nick-fury",
      filtered.nodes,
      filtered.edges
    );
    expect(path.found).toBe(true);
    expect(path.nodeIds).toEqual(["char:tony-stark", "char:nick-fury"]);
    expect(path.edgeIds).toEqual(["edge:tony-fury-ally"]);
  });
});
