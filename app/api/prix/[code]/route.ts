/**
 * GET /api/prix/{code}
 * Derniers prix relevés par la communauté Open Prices (lecture seule, sans compte).
 * Passe par notre serveur : le téléphone ne contacte pas Open Prices et sa
 * position n'est jamais demandée. Cache de 6 h.
 */
import { cacheLife } from "next/cache";
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { ErreurOff, lirePrixOff } from "@/lib/off";
import type { PrixReleve } from "@/lib/types";

async function prixEnCache(code: string): Promise<PrixReleve[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 7 * 86400 });
  return (await lirePrixOff(code)).slice(0, 20);
}

export async function GET(_req: Request, ctx: RouteContext<"/api/prix/[code]">) {
  const code = nettoyerCode((await ctx.params).code);
  if (!formatCodeAccepte(code)) return Response.json({ prix: [] }, { status: 400 });
  try {
    return Response.json(
      { prix: await prixEnCache(code) },
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800" } },
    );
  } catch (e) {
    const apres = e instanceof ErreurOff ? e.reessayerDansS : undefined;
    return Response.json(
      { prix: [], erreur: "Prix indisponibles" },
      { status: 503, headers: { "Cache-Control": "no-store", ...(apres ? { "Retry-After": String(apres) } : {}) } },
    );
  }
}
