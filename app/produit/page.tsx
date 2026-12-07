import { Suspense } from "react";
import type { Metadata } from "next";
import { PageProduit } from "@/components/PageProduit";
import type { EtatChargement } from "@/lib/api";
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { produitEnCache } from "@/lib/produit-serveur";

export const metadata: Metadata = { title: "Fiche produit" };

/**
 * Fiche détaillée : /produit?code=…
 * La fiche est rendue par le serveur (affichage immédiat, même sur un téléphone
 * modeste). Hors ligne, le service worker sert la dernière copie de la page et
 * la fiche est alors lue dans l'historique du téléphone.
 */
export default function Page({ searchParams }: PageProps<"/produit">) {
  return (
    <Suspense fallback={<Squelette />}>
      <FicheServeur searchParams={searchParams} />
    </Suspense>
  );
}

async function FicheServeur({ searchParams }: { searchParams: PageProps<"/produit">["searchParams"] }) {
  const brut = (await searchParams).code;
  const code = nettoyerCode(typeof brut === "string" ? brut : "");
  let initial: EtatChargement | undefined;
  if (formatCodeAccepte(code)) {
    try {
      const r = await produitEnCache(code);
      if (r.statut === "trouve") initial = { etat: "trouve", produit: r.produit, depuisCache: false };
      else if (r.statut === "inconnu") initial = { etat: "inconnu", code };
    } catch {
      // Open Food Facts indisponible : le téléphone réessaiera (avec repli sur l'historique).
    }
  }
  return <PageProduit initial={initial} />;
}

function Squelette() {
  return (
    <div aria-busy="true" className="min-h-[100dvh] space-y-3 px-3 pt-20">
      <div className="h-72 animate-pulse rounded-[28px] bg-bordure" />
      <div className="h-40 animate-pulse rounded-[24px] bg-bordure" />
    </div>
  );
}
