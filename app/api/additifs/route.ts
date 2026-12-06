/**
 * GET /api/additifs?tags=en:e322,en:e471
 * Fiches des additifs d'après la taxonomie Open Food Facts (nom, fonctions,
 * évaluation EFSA quand elle existe). Cache 7 jours : ces données bougent peu.
 */
import { cacheLife } from "next/cache";
import { lireAdditifsOff } from "@/lib/off";
import type { FicheAdditif } from "@/lib/types";

async function additifsEnCache(cle: string): Promise<FicheAdditif[]> {
  "use cache";
  cacheLife({ stale: 86400, revalidate: 7 * 86400, expire: 30 * 86400 });
  return lireAdditifsOff(cle.split(","));
}

export async function GET(req: Request) {
  const tags = (new URL(req.url).searchParams.get("tags") ?? "")
    .split(",")
    .filter((t) => /^en:e\d{3,4}[a-z]?(i{1,3}|iv|v)?$/i.test(t))
    .slice(0, 40)
    .sort();
  if (tags.length === 0) return Response.json({ additifs: [] });
  try {
    const additifs = await additifsEnCache(tags.join(","));
    return Response.json(
      { additifs },
      { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000" } },
    );
  } catch {
    return Response.json({ additifs: [], erreur: "Fiches indisponibles" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
