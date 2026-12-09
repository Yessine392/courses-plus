import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { PageProduit } from "@/components/PageProduit";
import type { EtatChargement } from "@/lib/api";
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { produitEnCache } from "@/lib/produit-serveur";

/**
 * Fiche détaillée : /produit/{code}
 * Rendue par le serveur puis gardée en cache (comme une page statique) :
 * le HTML complet de la fiche arrive d'un coup, sans attendre le JavaScript.
 * Hors ligne, le service worker renvoie vers /produit?code=…, qui lit
 * l'historique du téléphone.
 */

// Aucune fiche n'est construite à l'avance : chacune est rendue à la première visite, puis gardée en cache.
// (Un code d'exemple est requis par Next.js ; « exemple » n'est pas un code-barres valide.)
export function generateStaticParams() {
  return [{ code: "exemple" }];
}

export async function generateMetadata({ params }: PageProps<"/produit/[code]">): Promise<Metadata> {
  const code = nettoyerCode((await params).code);
  const etat = await lireEtat(code);
  return { title: etat?.etat === "trouve" ? (etat.produit.nom ?? "Fiche produit") : "Fiche produit" };
}

async function lireEtat(code: string): Promise<EtatChargement | undefined> {
  "use cache";
  if (!formatCodeAccepte(code)) return undefined;
  try {
    const r = await produitEnCache(code);
    if (r.statut === "trouve") return { etat: "trouve", produit: r.produit, depuisCache: false };
    if (r.statut === "inconnu") return { etat: "inconnu", code };
  } catch {
    // Open Food Facts indisponible : on ne garde pas longtemps cette page vide,
    // et le téléphone réessaiera (avec repli sur l'historique).
    cacheLife({ stale: 0, revalidate: 60, expire: 300 });
  }
  return undefined;
}

export default async function Page({ params }: PageProps<"/produit/[code]">) {
  const code = nettoyerCode((await params).code);
  return <PageProduit code={code} initial={await lireEtat(code)} />;
}
