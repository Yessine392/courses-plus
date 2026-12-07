/**
 * GET /api/produit/{code}
 * Proxy vers Open Food Facts avec cache de 24 h (cache Next.js + CDN).
 * Aucun journal applicatif : le code scanné n'est ni enregistré ni associé à une personne.
 */
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { ErreurOff } from "@/lib/off";
import { produitEnCache } from "@/lib/produit-serveur";
import type { ReponseProduit } from "@/lib/types";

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
