import { Suspense } from "react";
import type { Metadata } from "next";
import { PageProduitHorsLigne } from "@/components/PageProduit";

export const metadata: Metadata = { title: "Fiche produit", robots: { index: false } };

/**
 * /produit?code=… : version de la fiche entièrement construite sur le téléphone.
 * C'est la page gardée par le service worker pour le mode hors ligne : la fiche
 * est alors lue dans l'historique du téléphone. En ligne, on redirige vers
 * /produit/{code}, rendue par le serveur.
 */
export default function Page() {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-[100dvh] p-6 text-doux">Chargement…</div>}>
      <PageProduitHorsLigne />
    </Suspense>
  );
}
