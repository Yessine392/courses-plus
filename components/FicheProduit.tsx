"use client";
/**
 * Fiche détaillée d'un produit : notes, compatibilité, alternatives,
 * ingrédients, additifs, nutrition, labels, origine et source des données.
 */
import Link from "next/link";
import * as m from "motion/react-m";
import { Sparkle, AlertTriangle, ExternalLink, FlaskConical, Leaf, MapPin, PencilLine, Wheat, BarChart3, GitCompareArrows } from "lucide-react";
import { lienOff } from "@/lib/off";
import { labelsLisibles } from "@/lib/labels";
import { resumerProduit } from "@/lib/resume";
import { resumerCosmetique } from "@/lib/cosmetiques";
import { lireComparaison } from "@/lib/db";
import { useDonneesLocales } from "@/lib/hooks";
import { useEntreeAnimee } from "@/lib/entree";
import type { Produit } from "@/lib/types";
import { ActionsProduit } from "./ActionsProduit";
import { BoutonPeremption } from "./BoutonPeremption";
import { Additifs } from "./Additifs";
import { Alternatives } from "./Alternatives";
import { BarresNutrition } from "./BarresNutrition";
import { ImageProduit } from "./ImageProduit";
import { Ingredients } from "./Ingredients";
import { ParfumsAllergisants } from "./ParfumsAllergisants";
import { PrixCommunaute } from "./PrixCommunaute";
import { TroisNotes } from "./Notes";
import { Section } from "./Section";
import { Verdict } from "./Verdict";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";

const dateLongue = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(iso));

const lireComp = async () => lireComparaison();

const cascade = {
  cache: { opacity: 0, y: 14 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.05 * i, type: "spring" as const, stiffness: 260, damping: 26 } }),
};

export function FicheProduit({ produit, depuisCache }: { produit: Produit; depuisCache?: boolean }) {
  const t = useT();
  const animer = useEntreeAnimee();
  const { donnees: comparaison } = useDonneesLocales(lireComp, [] as string[]);
  const labels = labelsLisibles(produit.labels);
  const nom = nomDansLaLangue(produit, t);
  const beaute = produit.famille === "beaute";
  const base = beaute ? "Open Beauty Facts" : "Open Food Facts";
  const sansNutrition = Object.keys(produit.nutriments).every((k) => produit.nutriments[k as keyof typeof produit.nutriments] === undefined);
  const incomplet = !produit.ingredients || (!beaute && (!produit.nutriScore || sansNutrition));
  const blocs = [
    // 0 : en-tête
    <header key="entete" className="rounded-[28px] border border-bordure bg-surface-pleine p-4 shadow-douce sm:p-5">
      <div className="flex gap-4">
        <m.div layoutId={`image-${produit.code}`}>
          <ImageProduit src={produit.image ?? produit.imagePetite} alt={nom ? t("Photo de {nom}", { nom }) : t("Photo de ce produit")} taille={104} />
        </m.div>
        <div className="min-w-0 flex-1">
          <m.h1 id={`titre-${produit.code}`} layoutId={`titre-${produit.code}`} className="text-xl font-bold leading-tight sm:text-2xl">
            {nom ?? t("Produit sans nom")}
          </m.h1>
          <p className="mt-1 text-doux">{[produit.marque, produit.quantite].filter(Boolean).join(" · ") || t("Marque non renseignée")}</p>
          <p className="mt-1 text-xs text-doux">{t("Code-barres {code}", { code: produit.code })}</p>
        </div>
      </div>
      {beaute ? (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent-doux px-3 py-1 text-sm font-semibold text-accent">
          <Sparkle aria-hidden className="size-4" />{" "}{t("Cosmétique · Open Beauty Facts")}</p>
      ) : (
        <div className="mt-4">
          <TroisNotes nutri={produit.nutriScore} nova={produit.nova} green={produit.greenScore} />
        </div>
      )}
      <p className="mt-4 text-[1.05rem] font-medium leading-snug">{beaute ? resumerCosmetique(produit.ingredients, t) : resumerProduit(produit, t)}</p>
      <div className="mt-4 space-y-2">
        <ActionsProduit produit={produit} />
        <BoutonPeremption produit={produit} />
      </div>
      {comparaison.length >= 2 && comparaison.includes(produit.code) && (
        <Link href="/comparer" className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-[18px] bg-accent-doux text-sm font-semibold text-accent">
          <GitCompareArrows aria-hidden className="size-4" /> {t("Voir la comparaison ({n})", { n: comparaison.length })}
        </Link>
      )}
    </header>,
    <Verdict key="verdict" produit={produit} detail />,
    incomplet ? (
      <div key="incomplet" className="flex gap-3 rounded-[20px] bg-accent-doux p-4 text-sm">
        <AlertTriangle aria-hidden className="size-5 shrink-0 text-accent" />
        <p>
          {(() => {
            const [avant, apres = ""] = t("Certaines informations manquent sur cette fiche. Vous pouvez la compléter sur {base}, en quelques photos.").split("{base}");
            return (
              <>
                {avant}
                <a className="font-semibold underline underline-offset-2" href={lienOff(produit.code, produit.famille)} target="_blank" rel="noreferrer">
                  {base}
                </a>
                {apres}
              </>
            );
          })()}
        </p>
      </div>
    ) : null,
    beaute ? null : <Alternatives key="alternatives" produit={produit} />,
    <Section key="ingredients" titre={t("Ingrédients")} id="titre-ingredients" icone={<Wheat aria-hidden className="size-5 text-accent" />}>
      <Ingredients produit={produit} />
    </Section>,
    beaute ? (
      <Section key="parfums" titre={t("Parfums allergisants")} id="titre-parfums" icone={<Sparkle aria-hidden className="size-5 text-accent" />}>
        <ParfumsAllergisants ingredients={produit.ingredients} />
      </Section>
    ) : null,
    beaute ? null : <Section key="additifs" titre={produit.ingredients ? t("Additifs ({n})", { n: produit.additifs.length }) : t("Additifs")} id="titre-additifs" icone={<FlaskConical aria-hidden className="size-5 text-accent" />}>
      {produit.ingredients ? <Additifs tags={produit.additifs} /> : <p className="text-doux">{t("Impossible de détecter les additifs sans la liste des ingrédients.")}</p>}
    </Section>,
    beaute ? null : <PrixCommunaute key="prix" code={produit.code} />,
    beaute ? null : <Section key="nutrition" titre={t("Nutrition")} id="titre-nutrition" icone={<BarChart3 aria-hidden className="size-5 text-accent" />}>
      <BarresNutrition produit={produit} />
    </Section>,
    <Section key="labels" titre={t("Labels et origine")} id="titre-labels" icone={<Leaf aria-hidden className="size-5 text-accent" />}>
      {labels.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {labels.map((l) => (
            <li key={l} className="rounded-full bg-succes-doux px-3 py-1 text-sm font-medium text-succes">
              {t(l)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-doux">{t("Aucun label renseigné.")}</p>
      )}
      <p className="mt-3 flex items-start gap-2 text-sm">
        <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-doux" />
        <span>
          <span className="font-semibold">{t("Origine des ingrédients :")} </span>
          {produit.origine ?? t("non renseignée")}
          {produit.lieuxFabrication && (
            <>
              <br />
              <span className="font-semibold">{t("Lieu de fabrication :")} </span>
              {produit.lieuxFabrication}
            </>
          )}
        </span>
      </p>
    </Section>,
    <footer key="source" className="space-y-2 rounded-[24px] border border-bordure p-4 text-sm text-doux">
      <p>
        <span className="font-semibold text-texte">{t("Source : {base}", { base })}</span>
        {t(", base libre et collaborative (licence ODbL, photos CC-BY-SA).")}{" "}
        {produit.majOff && <>{t("Fiche mise à jour le {date}.", { date: dateLongue(produit.majOff, t.locale) })} </>}
        {depuisCache
          ? t("Lue par Courses + le {date} (copie enregistrée sur ce téléphone).", { date: dateLongue(produit.luLe, t.locale) })
          : t("Lue par Courses + le {date}.", { date: dateLongue(produit.luLe, t.locale) })}
      </p>
      <p>{t("Courses + informe, il ne remplace pas un avis médical. En cas d'allergie, l'étiquette du produit fait foi.")}</p>
      <p className="flex flex-wrap gap-3 pt-1">
        <a className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2" href={lienOff(produit.code, produit.famille)} target="_blank" rel="noreferrer">
          {t("Voir sur {base}", { base })} <ExternalLink aria-hidden className="size-3.5" />
        </a>
        <a className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2" href={lienOff(produit.code, produit.famille)} target="_blank" rel="noreferrer">{t("Corriger ou compléter")}{" "}<PencilLine aria-hidden className="size-3.5" />
        </a>
      </p>
    </footer>,
  ].filter(Boolean);

  return (
    <article className="space-y-3" aria-labelledby={`titre-${produit.code}`}>
      {blocs.map((bloc, i) => (
        <m.div key={i} custom={i} variants={cascade} initial={animer ? "cache" : false} animate="visible">
          {bloc}
        </m.div>
      ))}
    </article>
  );
}
