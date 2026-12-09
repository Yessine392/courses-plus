"use client";
/** Historique des produits scannés et favoris, avec recherche. Lisible hors ligne. */
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import * as m from "motion/react-m";
import { GitCompareArrows, Heart, History, ScanLine, Search, Trash2 } from "lucide-react";
import { effacerHistorique, lireComparaison, lireFavoris, lireHistorique, type EntreeHistorique } from "@/lib/db";
import { useDonneesLocales } from "@/lib/hooks";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { ImageProduit } from "./ImageProduit";
import { PastilleNova, PastilleNutri } from "./Notes";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";

/** Recherche insensible à la casse et aux accents. */
const simplifier = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function Historique() {
  const t = useT();
  const { donnees: entrees, pret } = useDonneesLocales(lireHistorique, [] as EntreeHistorique[]);
  const { donnees: favoris } = useDonneesLocales(lireFavoris, new Set<string>());
  const lireComp = useCallback(async () => lireComparaison(), []);
  const { donnees: comparaison } = useDonneesLocales(lireComp, [] as string[]);
  const [onglet, setOnglet] = useState<"tout" | "favoris">("tout");
  const [recherche, setRecherche] = useState("");

  const visibles = useMemo(() => {
    const q = simplifier(recherche.trim());
    return entrees.filter((e) => {
      if (onglet === "favoris" && !favoris.has(e.code)) return false;
      if (!q) return true;
      return simplifier(`${e.produit.nom ?? ""} ${e.produit.marque ?? ""} ${e.code}`).includes(q);
    });
  }, [entrees, favoris, onglet, recherche]);

  return (
    <div className="min-h-[100dvh] px-3">
      <EnTetePage titre={t("Historique")} />
      <p className="mb-4 px-1 text-[0.95rem] leading-relaxed text-doux">{t("Les produits que vous consultez restent lisibles ici, même sans réseau. Ils ne sont enregistrés que sur ce téléphone.")}</p>
      <div role="tablist" aria-label={t("Filtrer")} className="mb-3 grid grid-cols-2 gap-1 rounded-[20px] bg-bordure p-1">
        {(["tout", "favoris"] as const).map((o) => (
          <button
            key={o}
            role="tab"
            aria-selected={onglet === o}
            onClick={() => setOnglet(o)}
            className={`relative min-h-11 rounded-[16px] text-sm font-semibold ${onglet === o ? "" : "text-doux"}`}
          >
            {onglet === o && <m.span layoutId="onglet-historique" className="absolute inset-0 -z-0 rounded-[16px] bg-surface-pleine shadow-douce" />}
            <span className="relative inline-flex items-center gap-1.5">
              {o === "tout" ? <History aria-hidden className="size-4" /> : <Heart aria-hidden className="size-4" />}
              {o === "tout" ? t("Tous les produits") : t("Favoris ({n})", { n: favoris.size })}
            </span>
          </button>
        ))}
      </div>
      <div className="relative mb-4">
        <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-doux" />
        <label htmlFor="recherche" className="sr-only">{t("Rechercher dans l'historique")}</label>
        <input
          id="recherche"
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder={t("Nom, marque ou code")}
          className="min-h-12 w-full rounded-[18px] border border-bordure bg-surface-pleine ps-12 pe-4 outline-none focus:border-accent"
        />
      </div>

      {comparaison.length >= 2 && (
        <Link href="/comparer" className="aurore mb-4 flex min-h-12 items-center justify-center gap-2 rounded-[18px] font-semibold text-white shadow-douce">
          <GitCompareArrows aria-hidden className="size-5" /> {t("Comparer {n} produits", { n: comparaison.length })}
        </Link>
      )}

      {pret && entrees.length === 0 ? (
        <EtatMessage
          icone={<History aria-hidden className="size-8" />}
          titre={t("Aucun produit scanné pour l'instant")}
          actions={
            <Link href="/" className={classeBoutonSecondaire}>
              <ScanLine aria-hidden className="size-5" />{" "}{t("Scanner un produit")}</Link>
          }
        />
      ) : pret && visibles.length === 0 ? (
        <p className="py-8 text-center text-doux">{onglet === "favoris" && !recherche ? t("Aucun favori. Touchez le cœur sur une fiche pour l'ajouter.") : t("Aucun résultat.")}</p>
      ) : (
        <ul className="space-y-2">
          {visibles.map((e, i) => (
            <m.li key={e.code} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
              <Link href={`/produit/${e.code}`} className="flex items-center gap-3 rounded-[20px] border border-bordure bg-surface-pleine p-2 pe-3">
                <ImageProduit src={e.produit.imagePetite} alt="" taille={56} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-semibold">{nomDansLaLangue(e.produit, t) ?? t("Produit {code}", { code: e.code })}</span>
                    {favoris.has(e.code) && <Heart aria-label={t("Favori")} className="size-4 shrink-0 fill-current text-alerte" />}
                  </span>
                  <span className="block truncate text-sm text-doux">
                    {e.produit.marque ?? t("Marque inconnue")} · {new Intl.DateTimeFormat(t.locale, { dateStyle: "short" }).format(new Date(e.vuLe))}
                  </span>
                  <span className="mt-1 flex gap-1.5">
                    <PastilleNutri note={e.produit.nutriScore} />
                    <PastilleNova nova={e.produit.nova} />
                  </span>
                </span>
              </Link>
            </m.li>
          ))}
        </ul>
      )}

      {entrees.length > 0 && onglet === "tout" && !recherche && (
        <button
          type="button"
          className={`${classeBoutonSecondaire} mt-6 w-full text-doux`}
          onClick={() => {
            if (window.confirm(t("Effacer tout l'historique de ce téléphone ? Les favoris et la liste sont conservés."))) void effacerHistorique();
          }}
        >
          <Trash2 aria-hidden className="size-5" />{" "}{t("Effacer l'historique")}</button>
      )}
    </div>
  );
}
