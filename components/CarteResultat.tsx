"use client";
/**
 * Carte résultat qui glisse du bas après un scan (effet ressort).
 * Glisser vers le bas ou toucher « Scanner un autre » la referme.
 */
import Link from "next/link";
import * as m from "motion/react-m";
import { useDragControls, type PanInfo } from "motion/react";
import { useState } from "react";
import { ArrowRight, CloudOff, ListChecks, PackageSearch, RefreshCw, ScanLine, ServerCrash, X } from "lucide-react";
import { lienAjoutOff } from "@/lib/off";
import { resumerProduit } from "@/lib/resume";
import { resumerCosmetique } from "@/lib/cosmetiques";
import type { EtatChargement } from "@/lib/api";
import { ActionsProduit } from "./ActionsProduit";
import { BoutonPeremption } from "./BoutonPeremption";
import { classeBoutonPrincipal, classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { ImageProduit } from "./ImageProduit";
import { TroisNotes } from "./Notes";
import { Verdict } from "./Verdict";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";
import type { Correspondance } from "@/lib/liste-scan";
import { majArticle } from "@/lib/db";

/** Article de la liste relié au produit scanné (coché d'office si même code-barres). */
export type LienListe = Correspondance;
export type EtatCarte = { etat: "chargement"; code: string } | (EtatChargement & { liste?: LienListe | null });

export function CarteResultat({ resultat, fermer, reessayer }: { resultat: EtatCarte; fermer: () => void; reessayer: () => void }) {
  const t = useT();
  const controles = useDragControls();
  const surFinGlisse = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 600) fermer();
  };

  return (
    <m.section
      role="dialog"
      aria-modal="false"
      aria-labelledby="titre-carte"
      className="pb-securite fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl px-2"
      initial={{ y: "110%" }}
      animate={{ y: 0 }}
      exit={{ y: "110%" }}
      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.9 }}
      drag="y"
      dragListener={false}
      dragControls={controles}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.05, bottom: 0.7 }}
      onDragEnd={surFinGlisse}
    >
      <div className="verre-fort max-h-[82dvh] overflow-y-auto rounded-[28px] p-4 shadow-douce">
        {/* Poignée : sert aussi à glisser la carte */}
        <div className="-mt-1 mb-2 flex touch-none justify-center py-1" onPointerDown={(e) => controles.start(e)}>
          <span aria-hidden className="h-1.5 w-10 rounded-full bg-bordure" />
        </div>
        <button
          type="button"
          onClick={fermer}
          className="absolute end-5 top-4 grid size-11 place-items-center rounded-full text-doux hover:bg-bordure"
          aria-label={t("Fermer et scanner un autre produit")}
        >
          <X aria-hidden className="size-5" />
        </button>
        <Contenu resultat={resultat} fermer={fermer} reessayer={reessayer} />
      </div>
    </m.section>
  );
}

function Contenu({ resultat, fermer, reessayer }: { resultat: EtatCarte; fermer: () => void; reessayer: () => void }) {
  const t = useT();
  switch (resultat.etat) {
    case "chargement":
      return (
        <div aria-busy="true" className="space-y-3 pt-1">
          <h2 id="titre-carte" className="sr-only">
            {t("Recherche du produit {code}", { code: resultat.code })}
          </h2>
          <div className="flex gap-3">
            <div className="size-20 animate-pulse rounded-2xl bg-bordure" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-5 w-3/4 animate-pulse rounded-lg bg-bordure" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-bordure" />
            </div>
          </div>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 flex-1 animate-pulse rounded-[20px] bg-bordure" />
            ))}
          </div>
          <p className="text-center text-sm text-doux">{t("Code {code} : recherche dans Open Food Facts…", { code: resultat.code })}</p>
        </div>
      );

    case "trouve": {
      const p = resultat.produit;
      const nom = nomDansLaLangue(p, t);
      const resume = p.famille === "beaute" ? resumerCosmetique(p.ingredients, t) : resumerProduit(p, t);
      return (
        <div className="space-y-3">
          <div className="flex gap-3 pe-10">
            <m.div layoutId={`image-${p.code}`}>
              <ImageProduit src={p.imagePetite ?? p.image} alt={nom ? t("Photo de {nom}", { nom }) : t("Photo de ce produit")} taille={80} />
            </m.div>
            <div className="min-w-0 flex-1 pt-0.5">
              <m.h2 id="titre-carte" layoutId={`titre-${p.code}`} className="line-clamp-2 text-lg font-bold leading-tight">
                {nom ?? t("Produit sans nom")}
              </m.h2>
              <p className="truncate text-sm text-doux">{[p.marque, p.quantite].filter(Boolean).join(" · ") || t("Code {code}", { code: p.code })}</p>
            </div>
          </div>
          {p.famille === "beaute" ? (
            <p className="inline-flex rounded-full bg-accent-doux px-3 py-1 text-sm font-semibold text-accent">{t("Cosmétique · Open Beauty Facts")}</p>
          ) : (
            <TroisNotes nutri={p.nutriScore} nova={p.nova} green={p.greenScore} compact />
          )}
          <p className="text-[1.02rem] font-medium leading-snug">{resume}</p>
          {/* Annonce vocale complète pour les lecteurs d'écran */}
          <p className="sr-only" aria-live="polite">
            {p.famille === "beaute" ? (
              <>
                {nom ?? t("Produit")}. {resume}
              </>
            ) : (
              <>
                {nom ?? t("Produit")}.{" "}
                {t("Nutri-Score {nutri}. NOVA {nova}. Green-Score {green}.", {
                  nutri: p.nutriScore?.toUpperCase() ?? t("inconnu"),
                  nova: p.nova ?? t("inconnu"),
                  green: p.greenScore === "a-plus" ? t("A plus") : (p.greenScore?.toUpperCase() ?? t("inconnu")),
                })}{" "}
                {resume}
              </>
            )}
          </p>
          <Verdict produit={p} />
          {resultat.etat === "trouve" && resultat.liste && <ArticleDeLaListe key={p.code} lien={resultat.liste} />}
          {resultat.depuisCache && <p className="text-xs text-doux">{t("Copie enregistrée sur ce téléphone (réseau indisponible).")}</p>}
          <Link href={`/produit/${p.code}`} className={`${classeBoutonPrincipal} w-full`}>{t("Voir la fiche complète")}{" "}<ArrowRight aria-hidden className="size-5 rtl:-scale-x-100" />
          </Link>
          <ActionsProduit produit={p} />
          <BoutonPeremption produit={p} />
        </div>
      );
    }

    case "inconnu":
      return (
        <EtatMessage
          icone={<PackageSearch aria-hidden className="size-8" />}
          titre={t("Ce produit n'est pas encore dans la base commune")}
          actions={
            <>
              <a href={lienAjoutOff(resultat.code)} target="_blank" rel="noreferrer" className={classeBoutonPrincipal}>{t("L'ajouter sur Open Food Facts")}</a>
              <button type="button" onClick={fermer} className={classeBoutonSecondaire}>
                <ScanLine aria-hidden className="size-5" />{" "}{t("Scanner un autre produit")}</button>
            </>
          }
        >
          <span id="titre-carte" className="sr-only">{t("Produit inconnu")}</span>
          {t(
            "Le code {code} n'a pas encore de fiche. Open Food Facts est construit par des bénévoles : en ajoutant quelques photos, vous aidez toutes les personnes qui scanneront ce produit après vous.",
            { code: resultat.code },
          )}
        </EtatMessage>
      );

    case "hors-ligne":
      return (
        <EtatMessage
          icone={<CloudOff aria-hidden className="size-8" />}
          titre={t("Pas de réseau pour le moment")}
          actions={
            <>
              <button type="button" onClick={reessayer} className={classeBoutonPrincipal}>
                <RefreshCw aria-hidden className="size-5" />{" "}{t("Réessayer")}</button>
              <Link href="/liste" className={classeBoutonSecondaire}>{t("Ouvrir ma liste de courses")}</Link>
            </>
          }
        >
          <span id="titre-carte" className="sr-only">{t("Hors ligne")}</span>
          {t("Le code {code} n'a jamais été consulté sur ce téléphone. Votre historique, vos favoris et votre liste restent disponibles.", {
            code: resultat.code,
          })}
        </EtatMessage>
      );

    case "indisponible":
      return (
        <EtatMessage
          icone={<ServerCrash aria-hidden className="size-8" />}
          titre={t("Open Food Facts ne répond pas")}
          actions={
            <button type="button" onClick={reessayer} className={classeBoutonPrincipal}>
              <RefreshCw aria-hidden className="size-5" />{" "}{t("Réessayer")}</button>
          }
        >
          <span id="titre-carte" className="sr-only">{t("Service indisponible")}</span>
          {t(resultat.message)} {t("Ce n'est pas de votre faute : réessayez dans quelques secondes.")}
        </EtatMessage>
      );
  }
}

/** En magasin : l'article de la liste qui correspond au produit scanné. */
function ArticleDeLaListe({ lien }: { lien: LienListe }) {
  const t = useT();
  const [coche, setCoche] = useState(lien.sur);
  if (coche) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-[18px] bg-succes-doux px-3 py-2 text-sm font-semibold text-succes">
        <ListChecks aria-hidden className="size-5 shrink-0" />
        {t("Coché dans votre liste : {nom}", { nom: lien.article.libelle })}
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        void majArticle({ ...lien.article, coche: true });
        setCoche(true);
      }}
      className="flex min-h-11 w-full items-center gap-2 rounded-[18px] border border-dashed border-accent px-3 py-2 text-start text-sm font-semibold text-accent"
    >
      <ListChecks aria-hidden className="size-5 shrink-0" />
      {t("Cocher « {nom} » dans ma liste", { nom: lien.article.libelle })}
    </button>
  );
}
