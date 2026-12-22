import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadLocalGraph } from "@/lib/graph/load";
import { EDGE_TYPE_LABELS, type GraphNode } from "@/lib/graph/types";
import {
  TitleFullPage,
  type FilmDossierData,
} from "@/components/TitleFullPage";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  const decodedId = decodeURIComponent(id);
  const graph = loadLocalGraph();
  const node = graph.nodes.find((n) => n.id === decodedId);
  if (!node) return { title: "Title Not Found" };
  return {
    title: node.label,
    description: node.shortDescription,
  };
}

export default async function TitleDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const decodedId = decodeURIComponent(id);
  const graph = loadLocalGraph();
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const node = nodeMap.get(decodedId);

  if (!node) {
    notFound();
  }

  let dossier: FilmDossierData | null = null;
  try {
    const filePath = path.join(process.cwd(), "data", "dossiers.json");
    if (fs.existsSync(filePath)) {
      const all = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<
        string,
        FilmDossierData
      >;
      dossier = all[decodedId] ?? null;
    }
  } catch {
    dossier = null;
  }

  const relatedEdges = graph.edges.filter(
    (e) => e.source === node.id || e.target === node.id
  );
  const seen = new Set<string>();
  const linked: Array<{ entity: GraphNode; relation: string }> = [];
  for (const edge of relatedEdges) {
    const otherId = edge.source === node.id ? edge.target : edge.source;
    if (seen.has(otherId)) continue;
    const other = nodeMap.get(otherId);
    if (!other) continue;
    seen.add(otherId);
    linked.push({
      entity: other,
      relation: edge.type === "appears_in" ? "" : EDGE_TYPE_LABELS[edge.type],
    });
  }

  return (
    <TitleFullPage
      node={node}
      dossier={dossier}
      linked={linked}
      relatedEdges={relatedEdges}
    />
  );
}
