"use client";
/**
 * Liste de courses : articles libres ou produits scannés, à cocher en magasin.
 * Stockée dans IndexedDB : fonctionne sans réseau.
 */
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Check, ListChecks, Plus, ScanLine, Share2, Trash2, X } from "lucide-react";
import { ajouterArticle, lireListe, majArticle, retirerArticle, retirerCoches, type ArticleListe } from "@/lib/db";
import { useDonneesLocales } from "@/lib/hooks";
import { BilanListe } from "./BilanListe";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { ImageProduit } from "./ImageProduit";
import { PartageListe } from "./PartageListe";
import { PastilleNutri } from "./Notes";
import { useT } from "@/lib/langue";

export function ListeCourses() {
  const t = useT();
  const { donnees: articles, pret } = useDonneesLocales(lireListe, [] as ArticleListe[]);
  const [texte, setTexte] = useState("");
  const [partage, setPartage] = useState(false);
  const aCocher = articles.filter((a) => !a.coche);
  const coches = articles.filter((a) => a.coche);

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault();
    const libelle = texte.trim();
    if (!libelle) return;
    await ajouterArticle({ libelle });
    setTexte("");
  };

  return (
    <div className="min-h-[100dvh] px-3">
      <EnTetePage
        titre={t("Ma liste")}
        droite={
          articles.length > 0 && (
            <span className="flex items-center gap-2">
              <span className="rounded-full bg-accent-doux px-3 py-1 text-sm font-semibold text-accent" aria-label={t("{n} articles cochés sur {total}", { n: coches.length, total: articles.length })}>
                {coches.length} / {articles.length}
              </span>
              {aCocher.length > 0 && (
                <button type="button" onClick={() => setPartage(true)} aria-label={t("Partager la liste")} className="grid size-11 place-items-center rounded-full text-accent hover:bg-bordure">
                  <Share2 aria-hidden className="size-5" />
                </button>
              )}
            </span>
          )
        }
      />
      <form onSubmit={ajouter} className="mb-4 flex gap-2">
        <label htmlFor="nouvel-article" className="sr-only">{t("Ajouter un article")}</label>
        <input
          id="nouvel-article"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder={t("Ajouter un article…")}
          enterKeyHint="done"
          className="min-h-12 flex-1 rounded-[18px] border border-bordure bg-surface-pleine px-4 outline-none focus:border-accent"
        />
        <button type="submit" className="aurore grid size-12 place-items-center rounded-[18px] text-white shadow-douce" aria-label={t("Ajouter à la liste")}>
          <Plus aria-hidden className="size-6" />
        </button>
      </form>
      <p className="mb-4 px-1 text-[0.95rem] leading-relaxed text-doux">{t("Ajoutez vos articles ou des produits scannés, puis cochez-les en magasin. La liste reste sur ce téléphone et fonctionne sans réseau.")}</p>

      {pret && articles.length === 0 ? (
        <EtatMessage
          icone={<ListChecks aria-hidden className="size-8" />}
          titre={t("Votre liste est vide")}
          actions={
            <Link href="/" className={classeBoutonSecondaire}>
              <ScanLine aria-hidden className="size-5" />{" "}{t("Scanner un produit")}</Link>
          }
        />
      ) : (
        <ul className="space-y-2" aria-label={t("Articles à acheter")}>
          <AnimatePresence initial={false}>
            {[...aCocher, ...coches].map((a) => (
              <Ligne key={a.id} article={a} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {coches.length > 0 && (
        <button type="button" onClick={() => void retirerCoches()} className={`${classeBoutonSecondaire} mt-4 w-full`}>
          <Trash2 aria-hidden className="size-5" />{" "}{t("Retirer les articles cochés")}</button>
      )}

      <div className="mt-6">
        <BilanListe />
      </div>
      {partage && <PartageListe articles={articles} fermer={() => setPartage(false)} />}
    </div>
  );
}

function Ligne({ article }: { article: ArticleListe }) {
  const t = useT();
  return (
    <m.li
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: t.dir === "rtl" ? -40 : 40 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className={`flex items-center gap-3 rounded-[20px] border border-bordure bg-surface-pleine p-2 ps-3 ${article.coche ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={article.coche}
        aria-label={article.coche ? t("{nom}, acheté", { nom: article.libelle }) : article.libelle}
        onClick={() => void majArticle({ ...article, coche: !article.coche })}
        className={`grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors ${
          article.coche ? "aurore border-transparent text-white" : "border-bordure"
        }`}
      >
        {article.coche && <Check aria-hidden className="size-5" strokeWidth={3} />}
      </button>
      {article.code && <ImageProduit src={article.image} alt="" taille={40} />}
      <span className="min-w-0 flex-1">
        {article.code ? (
          <Link href={`/produit/${article.code}`} className={`block truncate font-medium ${article.coche ? "line-through" : ""}`}>
            {article.libelle}
          </Link>
        ) : (
          <span className={`block truncate font-medium ${article.coche ? "line-through" : ""}`}>{article.libelle}</span>
        )}
        {article.code && article.nutriScore && (
          <span className="mt-0.5 block">
            <PastilleNutri note={article.nutriScore} />
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={() => void retirerArticle(article.id)}
        className="grid size-11 shrink-0 place-items-center rounded-full text-doux hover:bg-bordure"
        aria-label={t("Retirer {nom}", { nom: article.libelle })}
      >
        <X aria-hidden className="size-5" />
      </button>
    </m.li>
  );
}
