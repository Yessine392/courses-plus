"use client";
/** Actions sur un produit : favori, ajout à la liste, comparaison. */
import { useCallback, useState } from "react";
import { Check, GitCompareArrows, Heart, ListPlus } from "lucide-react";
import { ajouterArticle, basculerComparaison, basculerFavori, estFavori, lireComparaison } from "@/lib/db";
import { useDonneesLocales } from "@/lib/hooks";
import type { Produit } from "@/lib/types";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";

const classe =
  "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[18px] border border-bordure bg-surface-pleine px-3 text-sm font-semibold transition active:scale-[0.97]";

export function ActionsProduit({ produit }: { produit: Produit }) {
  const t = useT();
  const lireFav = useCallback(() => estFavori(produit.code), [produit.code]);
  const lireComp = useCallback(async () => lireComparaison().includes(produit.code), [produit.code]);
  const { donnees: favori } = useDonneesLocales(lireFav, false);
  const { donnees: enComparaison } = useDonneesLocales(lireComp, false);
  const [ajoute, setAjoute] = useState(false);
  const nom = nomDansLaLangue(produit, t) ?? t("Produit {code}", { code: produit.code });

  return (
    <div className="flex gap-2">
      <button type="button" className={classe} aria-pressed={favori} onClick={() => basculerFavori(produit.code)}>
        <Heart aria-hidden className={`size-5 ${favori ? "fill-current text-alerte" : ""}`} />
        {t("Favori")}
        <span className="sr-only"> {favori ? t("(ajouté, toucher pour retirer)") : t("(toucher pour ajouter)")}</span>
      </button>
      <button
        type="button"
        className={classe}
        onClick={async () => {
          await ajouterArticle({ libelle: nom, code: produit.code, image: produit.imagePetite, nutriScore: produit.nutriScore });
          setAjoute(true);
        }}
      >
        {ajoute ? <Check aria-hidden className="size-5 text-succes" /> : <ListPlus aria-hidden className="size-5" />}
        {ajoute ? t("Dans la liste") : t("Liste")}
      </button>
      <button type="button" className={classe} aria-pressed={enComparaison} onClick={() => basculerComparaison(produit.code)}>
        <GitCompareArrows aria-hidden className={`size-5 ${enComparaison ? "text-accent" : ""}`} />
        {enComparaison ? t("Comparé") : t("Comparer")}
      </button>
    </div>
  );
}
