/**
 * GET /api/alternatives?code=…&categories=en:a,en:b&nutri=e&nova=4
 * Renvoie jusqu'à 30 produits de la même catégorie, mieux notés.
 * Le choix final (selon les critères personnels) se fait sur le téléphone :
 * les préférences de l'utilisateur ne sont jamais envoyées au serveur.
 */
import { cacheLife } from "next/cache";
import { categoriesARechercher, filtrerMeilleurs } from "@/lib/alternatives";
import { formatCodeAccepte } from "@/lib/codebarre";
import { chercherCategorieOff, lireNova, lireNutriScore } from "@/lib/off";
import type { Candidat } from "@/lib/types";

const NOTES = ["a", "b", "c", "d", "e"];

async function categorieEnCache(categorie: string, notesAdmises: string[]): Promise<Candidat[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
  return chercherCategorieOff(categorie, notesAdmises, 100);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") ?? "";
  const categories = (url.searchParams.get("categories") ?? "").split(",").filter((c) => /^en:[a-z0-9-]+$/.test(c));
  const ref = {
    code,
    nutriScore: lireNutriScore(url.searchParams.get("nutri")),
    nova: lireNova(url.searchParams.get("nova")),
  };
  if (!formatCodeAccepte(code) || categories.length === 0) {
    return Response.json({ candidats: [] }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  }
  try {
    let meilleurs: Candidat[] = [];
    // Catégorie la plus précise d'abord ; la parente seulement s'il manque des candidats.
    for (const cat of categoriesARechercher(categories)) {
      // Nutri-Scores au moins aussi bons que celui du produit (à égalité, NOVA doit être meilleur).
      const notesAdmises = ref.nutriScore ? NOTES.slice(0, NOTES.indexOf(ref.nutriScore) + 1) : NOTES;
      const trouves = filtrerMeilleurs(ref, await categorieEnCache(cat, notesAdmises));
      meilleurs = [...meilleurs, ...trouves.filter((t) => !meilleurs.some((m) => m.code === t.code))];
      if (meilleurs.length >= 6) break;
    }
    return Response.json(
      { candidats: meilleurs.slice(0, 30) },
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return Response.json({ candidats: [], erreur: "Recherche indisponible" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
