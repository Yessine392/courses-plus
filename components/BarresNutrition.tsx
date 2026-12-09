"use client";
/** Valeurs nutritionnelles pour 100 g / 100 ml, en barres « faible / modéré / élevé ». */
import * as m from "motion/react-m";
import { useEntreeAnimee } from "@/lib/entree";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { formaterNombre, LIBELLE_NIVEAU, lignesNutrition } from "@/lib/nutrition";
import type { Niveau, Produit } from "@/lib/types";
import { useT } from "@/lib/langue";

const COULEUR: Record<Niveau, string> = { low: "#038141", moderate: "#e0a100", high: "#ee8100" };
const ICONE = { low: ArrowDown, moderate: Minus, high: ArrowUp };

export function BarresNutrition({ produit }: { produit: Produit }) {
  const t = useT();
  const animer = useEntreeAnimee();
  const lignes = lignesNutrition(produit).filter((l) => l.valeur !== undefined);
  if (lignes.length === 0) {
    return <p className="text-doux">{t("Les valeurs nutritionnelles n'ont pas encore été saisies pour ce produit.")}</p>;
  }
  return (
    <div>
      <ul className="space-y-3">
        {lignes.map((l, i) => {
          const Icone = l.niveau ? ICONE[l.niveau] : null;
          return (
            <li key={l.cle} className={l.libelle.startsWith("dont") ? "ps-4" : ""}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className={l.libelle.startsWith("dont") ? "text-doux" : "font-medium"}>{t(l.libelle)}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold" dir="ltr">
                    {formaterNombre(l.valeur!, t.locale)} {l.unite}
                  </span>
                  {l.niveau && Icone && (
                    <span className="inline-flex min-w-[4.6rem] items-center justify-end gap-0.5 text-xs font-semibold" style={{ color: "var(--texte)" }}>
                      <Icone aria-hidden className="size-3.5" style={{ color: COULEUR[l.niveau] }} />
                      {t(LIBELLE_NIVEAU[l.niveau])}
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-bordure" aria-hidden>
                <m.div
                  className="h-full origin-left rounded-full rtl:origin-right"
                  style={{ background: l.niveau ? COULEUR[l.niveau] : "var(--accent)", width: `${Math.max(3, l.remplissage * 100)}%` }}
                  initial={animer ? { scaleX: 0 } : false}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-doux">
        {produit.pour === "100ml" ? t("Valeurs pour 100 ml.") : t("Valeurs pour 100 g.")}{" "}
        {t("Repères « faible / modéré / élevé » : seuils officiels de l'étiquetage nutritionnel britannique (FSA), utilisés par Open Food Facts.")}
      </p>
    </div>
  );
}
