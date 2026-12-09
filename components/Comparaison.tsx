"use client";
/** Comparaison côte à côte de 2 ou 3 produits (sélectionnés depuis les fiches). */
import { useCallback } from "react";
import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import { analyserProduit } from "@/lib/preferences";
import { basculerComparaison, lireComparaison, produitLocal, viderComparaison } from "@/lib/db";
import { useCriteres, useDonneesLocales } from "@/lib/hooks";
import { formaterNombre, LIBELLE_NIVEAU, lignesNutrition } from "@/lib/nutrition";
import { resumerProduit } from "@/lib/resume";
import type { Produit } from "@/lib/types";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { ImageProduit } from "./ImageProduit";
import { PastilleNova, PastilleNutri } from "./Notes";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";

export function Comparaison() {
  const t = useT();
  const criteres = useCriteres();
  const lire = useCallback(async () => {
    const codes = lireComparaison();
    const produits = await Promise.all(codes.map((c) => produitLocal(c)));
    return produits.filter((p): p is Produit => Boolean(p));
  }, []);
  const { donnees: produits, pret } = useDonneesLocales(lire, [] as Produit[]);

  if (!pret) return <div className="px-3"><EnTetePage titre={t("Comparer")} retour /><div aria-busy="true" className="h-64 animate-pulse rounded-[24px] bg-bordure" /></div>;
  if (produits.length < 2) {
    return (
      <div className="px-3">
        <EnTetePage titre={t("Comparer")} retour />
        <EtatMessage
          icone={<GitCompareArrows aria-hidden className="size-8" />}
          titre={t("Choisissez 2 ou 3 produits")}
          actions={
            <Link href="/historique" className={classeBoutonSecondaire}>{t("Ouvrir mon historique")}</Link>
          }
        >
          {t("Sur la fiche d'un produit, touchez « Comparer ».")} {produits.length === 1 ? t("Un produit est déjà sélectionné.") : ""}
        </EtatMessage>
      </div>
    );
  }

  const lignesParProduit = produits.map((p) => lignesNutrition(p));
  const cles = ["energie", "fat", "saturated-fat", "sugars", "salt", "fibres", "proteines"];

  return (
    <div className="px-3">
      <EnTetePage
        titre={t("Comparer")}
        retour
        droite={
          <button type="button" onClick={viderComparaison} className="rounded-full px-3 py-2 text-sm font-semibold text-accent">{t("Tout retirer")}</button>
        }
      />
      <div className="overflow-x-auto rounded-[24px] border border-bordure bg-surface-pleine shadow-douce">
        <table className="w-full min-w-[34rem] table-fixed text-sm">
          <caption className="sr-only">{t("Comparaison de {n} produits", { n: produits.length })}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-32 p-3 text-start align-bottom text-xs font-semibold uppercase text-doux">{t("Produit")}</th>
              {produits.map((p) => (
                <th key={p.code} scope="col" className="p-3 text-start align-top font-normal">
                  <div className="flex items-start justify-between gap-1">
                    <ImageProduit src={p.imagePetite} alt="" taille={56} />
                    <button type="button" onClick={() => basculerComparaison(p.code)} className="grid size-9 place-items-center rounded-full hover:bg-bordure" aria-label={t("Retirer {nom} de la comparaison", { nom: nomDansLaLangue(p, t) ?? p.code })}>
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                  <Link href={`/produit/${p.code}`} className="mt-2 line-clamp-2 font-semibold">
                    {nomDansLaLangue(p, t) ?? p.code}
                  </Link>
                  <span className="block truncate text-xs text-doux">{p.marque}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-bordure">
            <Ligne titre={t("Nutri-Score")}>{produits.map((p) => <PastilleNutri key={p.code} note={p.nutriScore} />)}</Ligne>
            <Ligne titre={t("NOVA")}>{produits.map((p) => <PastilleNova key={p.code} nova={p.nova} />)}</Ligne>
            <Ligne titre={t("Green-Score")}>{produits.map((p) => <span key={p.code} className="font-semibold">{p.greenScore ? (p.greenScore === "a-plus" ? t("A+") : p.greenScore.toUpperCase()) : t("Non calculé")}</span>)}</Ligne>
            <Ligne titre={t("En bref")}>{produits.map((p) => <span key={p.code}>{resumerProduit(p, t)}</span>)}</Ligne>
            <Ligne titre={t("Mes critères")}>
              {produits.map((p) => {
                const v = analyserProduit(p, criteres, t);
                return <span key={p.code} className={v.statut === "attention" ? "font-semibold text-alerte" : v.statut === "compatible" ? "font-semibold text-succes" : "text-doux"}>{v.titre}</span>;
              })}
            </Ligne>
            <Ligne titre={t("Additifs")}>{produits.map((p) => <span key={p.code}>{p.ingredients ? p.additifs.length : "?"}</span>)}</Ligne>
            {cles.map((cle) => {
              const libelle = t(lignesParProduit[0].find((l) => l.cle === cle)?.libelle ?? cle);
              return (
                <Ligne key={cle} titre={`${libelle} (100 g)`}>
                  {lignesParProduit.map((lignes, i) => {
                    const l = lignes.find((x) => x.cle === cle)!;
                    return (
                      <span key={produits[i].code} className="tabular-nums" dir="ltr">
                        {l.valeur !== undefined ? `${formaterNombre(l.valeur, t.locale)} ${l.unite}` : "?"}
                        {l.niveau && <span className="block text-xs text-doux">{t(LIBELLE_NIVEAU[l.niveau])}</span>}
                      </span>
                    );
                  })}
                </Ligne>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-doux">{t("Données Open Food Facts enregistrées sur ce téléphone lors de votre consultation. « ? » : information manquante.")}</p>
    </div>
  );
}

function Ligne({ titre, children }: { titre: string; children: React.ReactNode[] }) {
  return (
    <tr>
      <th scope="row" className="p-3 text-start align-top text-xs font-semibold text-doux">
        {titre}
      </th>
      {children.map((c, i) => (
        <td key={i} className="p-3 align-top">
          {c}
        </td>
      ))}
    </tr>
  );
}
