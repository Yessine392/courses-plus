/**
 * GET /api/produit/{code}
 * Proxy vers Open Food Facts avec cache de 24 h (cache Next.js + CDN).
 * Aucun journal applicatif : le code scanné n'est ni enregistré ni associé à une personne.
 */
import { cacheLife } from "next/cache";
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { ErreurOff, lireProduitOff } from "@/lib/off";
import type { ReponseProduit } from "@/lib/types";

/** Résultat mis en cache 24 h (« use cache » ne peut pas être dans le handler lui-même). */
async function produitEnCache(code: string): Promise<ReponseProduit> {
  "use cache";
  const produit = await lireProduitOff(code);
  if (produit) {
    cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
    return { statut: "trouve", produit };
  }
  // Un produit inconnu peut être ajouté à tout moment : cache plus court.
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return { statut: "inconnu", code };
}

export async function GET(_req: Request, ctx: RouteContext<"/api/produit/[code]">) {
  const code = nettoyerCode((await ctx.params).code);
  if (!formatCodeAccepte(code)) {
    return Response.json({ statut: "erreur", message: "Code-barres invalide.", temporaire: false } satisfies ReponseProduit, {
      status: 400,
    });
  }
  try {
    const rep = await produitEnCache(code);
    const duree = rep.statut === "trouve" ? 86400 : 3600;
    return Response.json(rep, {
      headers: {
        // Le CDN de Vercel partage la réponse entre tous les utilisateurs : moins d'appels à OFF.
        "Cache-Control": `public, max-age=300, s-maxage=${duree}, stale-while-revalidate=${duree * 7}`,
      },
    });
  } catch (e) {
    const message = e instanceof ErreurOff ? e.message : "Erreur inattendue.";
    return Response.json({ statut: "erreur", message, temporaire: true } satisfies ReponseProduit, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
