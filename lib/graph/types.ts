import { z } from "zod";

export const NodeTypeSchema = z.enum([
  "character",
  "film",
  "show",
  "event",
  "artifact",
  "team",
  "location",
]);
export type NodeType = z.infer<typeof NodeTypeSchema>;

export const EdgeTypeSchema = z.enum([
  "appears_in",
  "allied_with",
  "enemy_of",
  "killed",
  "wielded",
  "owns",
  "member_of",
  "caused",
  "located_in",
  "mentor_of",
  "family_of",
]);
export type EdgeType = z.infer<typeof EdgeTypeSchema>;

export const SpoilerLevelSchema = z.enum(["none", "minor", "major", "post-credit"]);
export type SpoilerLevel = z.infer<typeof SpoilerLevelSchema>;

export const InUniverseDateSchema = z.object({
  display: z.string().min(1),
  sortKey: z.number(),
});
export type InUniverseDate = z.infer<typeof InUniverseDateSchema>;

export const GraphNodeSchema = z.object({
  id: z.string().min(1),
  type: NodeTypeSchema,
  label: z.string().min(1),
  aliases: z.array(z.string()).optional(),
  shortDescription: z.string().min(1).max(200),
  longDescription: z.string().min(1),
  imageUrl: z.string().url().optional(),
  releaseOrder: z.number().int().positive().optional(),
  inUniverseDate: InUniverseDateSchema.optional(),
  phase: z.number().int().positive(),
  saga: z.string().min(1).default("Infinity Saga"),
  firstAppearance: z.string().min(1),
  spoilerLevel: SpoilerLevelSchema.default("none"),
  sourceUrl: z.string().url(),
  sourceLicense: z.string().min(1).default("CC BY-SA 3.0"),
});
export type GraphNode = z.infer<typeof GraphNodeSchema>;

export const GraphEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  type: EdgeTypeSchema,
  label: z.string().optional(),
  evidence: z.string().min(1),
  sourceUrl: z.string().url(),
  revealedAt: z.string().min(1),
});
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;

export const TextChunkSchema = z.object({
  id: z.string().min(1),
  nodeIds: z.array(z.string().min(1)).min(1),
  text: z.string().min(1),
  sourceUrl: z.string().url(),
  revealedAt: z.string().min(1),
  embedding: z.array(z.number()).optional(),
});
export type TextChunk = z.infer<typeof TextChunkSchema>;

export const MediaReleaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int(),
  releaseOrder: z.number().int().positive(),
  phase: z.number().int().positive(),
  saga: z.string().min(1),
  kind: z.enum(["film", "show"]),
  inScopeForV1: z.boolean().default(true),
});
export type MediaRelease = z.infer<typeof MediaReleaseSchema>;

export const GraphDataSchema = z.object({
  version: z.string().default("1.0.0"),
  attribution: z
    .string()
    .default(
      "Marvel Cinematic Universe Wiki contributors (CC BY-SA 3.0). Derived dataset is licensed under CC BY-SA 3.0."
    ),
  releases: z.array(MediaReleaseSchema),
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
  chunks: z.array(TextChunkSchema).default([]),
});
export type GraphData = z.infer<typeof GraphDataSchema>;

export type ViewMode =
  | "graph"
  | "timeline-release"
  | "timeline-chronology"
  | "film";

export type SpoilerCutoff = string | "all" | "none";

export const NODE_TYPE_META: Record<
  NodeType,
  { label: string; colorVar: string; hex: string }
> = {
  character: { label: "Character", colorVar: "var(--node-character)", hex: "#38bdf8" },
  film: { label: "Film", colorVar: "var(--node-film)", hex: "#f59e0b" },
  show: { label: "Show", colorVar: "var(--node-show)", hex: "#fb7185" },
  event: { label: "Event", colorVar: "var(--node-event)", hex: "#ef4444" },
  artifact: { label: "Artifact", colorVar: "var(--node-artifact)", hex: "#a855f7" },
  team: { label: "Team", colorVar: "var(--node-team)", hex: "#10b981" },
  location: { label: "Location", colorVar: "var(--node-location)", hex: "#6366f1" },
};

export const EDGE_TYPE_LABELS: Record<EdgeType, string> = {
  appears_in: "Appears in",
  allied_with: "Allied with",
  enemy_of: "Enemy of",
  killed: "Killed",
  wielded: "Wielded",
  owns: "Owns",
  member_of: "Member of",
  caused: "Caused",
  located_in: "Located in",
  mentor_of: "Mentor of",
  family_of: "Family of",
};

export const ALL_EDGE_TYPES: EdgeType[] = Object.keys(EDGE_TYPE_LABELS) as EdgeType[];

export const DEFAULT_MCU_RELEASES: MediaRelease[] = [
  {
    id: "film:iron-man-2008",
    title: "Iron Man",
    year: 2008,
    releaseOrder: 1,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  {
    id: "film:the-incredible-hulk-2008",
    title: "The Incredible Hulk",
    year: 2008,
    releaseOrder: 2,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  {
    id: "film:iron-man-2-2010",
    title: "Iron Man 2",
    year: 2010,
    releaseOrder: 3,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  {
    id: "film:thor-2011",
    title: "Thor",
    year: 2011,
    releaseOrder: 4,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  {
    id: "film:captain-america-the-first-avenger-2011",
    title: "Captain America: The First Avenger",
    year: 2011,
    releaseOrder: 5,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  {
    id: "film:the-avengers-2012",
    title: "The Avengers",
    year: 2012,
    releaseOrder: 6,
    phase: 1,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: true,
  },
  // Future-phase milestones used strictly for spoiler-gating future reveals (e.g. Infinity Stones)
  {
    id: "film:thor-the-dark-world-2013",
    title: "Thor: The Dark World",
    year: 2013,
    releaseOrder: 8,
    phase: 2,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
  {
    id: "film:guardians-of-the-galaxy-2014",
    title: "Guardians of the Galaxy",
    year: 2014,
    releaseOrder: 10,
    phase: 2,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
  {
    id: "film:avengers-age-of-ultron-2015",
    title: "Avengers: Age of Ultron",
    year: 2015,
    releaseOrder: 11,
    phase: 2,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
  {
    id: "film:doctor-strange-2016",
    title: "Doctor Strange",
    year: 2016,
    releaseOrder: 14,
    phase: 3,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
  {
    id: "film:avengers-infinity-war-2018",
    title: "Avengers: Infinity War",
    year: 2018,
    releaseOrder: 19,
    phase: 3,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
  {
    id: "film:avengers-endgame-2019",
    title: "Avengers: Endgame",
    year: 2019,
    releaseOrder: 22,
    phase: 3,
    saga: "Infinity Saga",
    kind: "film",
    inScopeForV1: false,
  },
];
