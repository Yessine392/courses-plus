"use client";
/**
 * Liste des additifs, dépliables : nom, fonction et évaluation de l'EFSA
 * telles que fournies par Open Food Facts. Ton factuel, source toujours citée.
 */
import { useEffect, useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { chargerAdditifs } from "@/lib/api";
import { enumererListe } from "@/lib/i18n";
import type { FicheAdditif } from "@/lib/types";
import { useT } from "@/lib/langue";

// i18n : valeurs traduites à l'affichage
const TEXTE_RISQUE = {
  eleve: "risque élevé de dépasser la dose journalière admissible pour une partie de la population",
  modere: "risque modéré de dépasser la dose journalière admissible pour une partie de la population",
  aucun: "pas de risque de dépassement de la dose journalière admissible identifié",
};

export function Additifs({ tags }: { tags: string[] }) {
  const t = useT();
  const [fiches, setFiches] = useState<FicheAdditif[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const cle = tags.join(",");

  useEffect(() => {
    let annule = false;
    if (!cle) return;
    chargerAdditifs(cle.split(","))
      .then((f) => !annule && setFiches(f))
      .catch(() => !annule && setErreur(true));
    return () => {
      annule = true;
    };
  }, [cle]);

  if (tags.length === 0) return <p className="text-doux">{t("Aucun additif détecté dans la liste des ingrédients.")}</p>;

  // Tant que les fiches ne sont pas chargées (ou hors ligne), on affiche les codes.
  const liste: FicheAdditif[] =
    fiches ?? tags.map((t) => ({ tag: t, nom: t.replace(/^en:/, "").toUpperCase(), fonctions: [], evaluation: null }));

  return (
    <div>
      <ul className="divide-y divide-bordure">
        {liste.map((f) => {
          const estOuvert = ouvert === f.tag;
          return (
            <li key={f.tag}>
              <button
                type="button"
                aria-expanded={estOuvert}
                onClick={() => setOuvert(estOuvert ? null : f.tag)}
                className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-start"
              >
                <span>
                  <span className="font-semibold">{(t.langue !== "fr" && f.nomsTraduits?.[t.langue]) || f.nom}</span>
                  {f.fonctions.length > 0 && <span className="block text-sm text-doux">{enumererListe(t, f.fonctions.map((x) => t(x)))}</span>}
                </span>
                <ChevronDown aria-hidden className={`size-5 shrink-0 transition-transform ${estOuvert ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {estOuvert && (
                  <m.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-2 pb-3 text-sm leading-relaxed">
                      {f.fonctions.length > 0 && (
                        <p>{t("Rôle dans le produit : {liste}.", { liste: enumererListe(t, f.fonctions.map((x) => t(x))) })}</p>
                      )}
                      {f.evaluation ? (
                        <p>
                          {t("L'Autorité européenne de sécurité des aliments (EFSA) a évalué cet additif{date}.", {
                            date: f.evaluation.date ? ` (${f.evaluation.date.replace(/\//g, "-")})` : "",
                          })}
                          {f.evaluation.risque && <> {t("D'après la synthèse d'Open Food Facts : {risque}.", { risque: t(TEXTE_RISQUE[f.evaluation.risque]) })}</>}
                          {f.evaluation.groupes95e.length > 0 && (
                            <> {t("Groupes concernés chez les plus forts consommateurs : {liste}.", { liste: enumererListe(t, f.evaluation.groupes95e.map((x) => t(x))) })}</>
                          )}
                        </p>
                      ) : (
                        <p className="text-doux">{t("Open Food Facts ne fournit pas d'évaluation des risques pour cet additif.")}</p>
                      )}
                      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-doux">
                        <span>{t("Source : Open Food Facts")}</span>
                        <a
                          className="inline-flex items-center gap-1 underline underline-offset-2"
                          href={`https://world.openfoodfacts.org/facets/additives/${f.tag.replace(/^en:/, "")}`}
                          target="_blank"
                          rel="noreferrer"
                        >{t("Fiche OFF")}{" "}<ExternalLink aria-hidden className="size-3" />
                        </a>
                        {f.evaluation?.url && (
                          <a className="inline-flex items-center gap-1 underline underline-offset-2" href={f.evaluation.url} target="_blank" rel="noreferrer">{t("Avis EFSA")}{" "}<ExternalLink aria-hidden className="size-3" />
                          </a>
                        )}
                      </p>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      {erreur && <p className="mt-2 text-xs text-doux">{t("Détails des additifs indisponibles pour le moment (hors ligne ?).")}</p>}
      <p className="mt-3 text-xs text-doux">{t("Un additif autorisé en Europe a été jugé sûr aux doses d'usage. Ces informations servent à comprendre, pas à juger.")}</p>
    </div>
  );
}
