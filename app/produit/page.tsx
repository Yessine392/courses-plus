import { Suspense } from "react";
import type { Metadata } from "next";
import { PageProduit } from "@/components/PageProduit";

export const metadata: Metadata = { title: "Fiche produit" };

/**
 * Fiche détaillée : /produit?code=…
 * Une seule page statique pour tous les produits, ce qui permet de l'ouvrir
 * hors ligne (les données viennent alors de l'historique du téléphone).
 */
/**
 * Petit script lancé dès la lecture du HTML : la fiche est demandée au serveur
 * pendant que l'appli se charge, au lieu d'attendre la fin du chargement.
 */
const PRECHARGEMENT = `try{var c=new URLSearchParams(location.search).get("code");if(c&&/^\\d{6,14}$/.test(c)&&navigator.onLine!==false){window.__prechargement={code:c,reponse:fetch("/api/produit/"+c).then(function(r){return r.json()})}}}catch(e){}`;

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PRECHARGEMENT }} />
    <Suspense fallback={<div aria-busy="true" className="min-h-[100dvh] p-6 text-doux">Chargement…</div>}>
      <PageProduit />
    </Suspense>
    </>
  );
}
