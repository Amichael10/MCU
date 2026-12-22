import fs from "node:fs";
import path from "node:path";

export interface FilmDossier {
  id: string;
  title: string;
  year?: number;
  phase?: number;
  director?: string;
  writers?: string;
  runtime?: string;
  releaseDate?: string;
  tagline?: string;
  plot?: string;
  quotes?: Array<{ line: string; speaker?: string }>;
  screenplayUrl?: string;
  screenplaySource?: string;
  sourceUrl?: string;
}

let cachedDossiers: Record<string, FilmDossier> | null = null;

function loadDossiers(): Record<string, FilmDossier> {
  if (process.env.NODE_ENV === "production" && cachedDossiers) {
    return cachedDossiers;
  }
  const filePath = path.join(process.cwd(), "data", "dossiers.json");
  if (!fs.existsSync(filePath)) return {};
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<
    string,
    FilmDossier
  >;
  cachedDossiers = parsed;
  return parsed;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const dossiers = loadDossiers();
  const entry = dossiers[decodedId];
  if (!entry) {
    return Response.json({ dossier: null }, { status: 200 });
  }
  return Response.json({ dossier: entry }, { status: 200 });
}
