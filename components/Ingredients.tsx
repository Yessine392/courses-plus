"use client";
/** Liste d'ingrédients avec les allergènes surlignés (et soulignés : pas seulement la couleur). */
import { nomAllergene, segmenterIngredients } from "@/lib/allergenes";
import type { Produit } from "@/lib/types";
import { useT } from "@/lib/langue";
import { ingredientsDansLaLangue } from "@/lib/i18n";

export function Ingredients({ produit }: { produit: Produit }) {
  const t = useT();
  const tags = [...produit.allergenes, ...produit.traces];
  const texte = ingredientsDansLaLangue(produit, t);
  return (
    <div className="space-y-3 text-[0.95rem] leading-relaxed">
      {texte ? (
        // Texte saisi par la communauté (souvent en français) : sens d'écriture selon son contenu.
        <p dir="auto">
          {segmenterIngredients(texte, tags).map((s, i) =>
            s.allergene ? (
              <mark key={i} className="rounded-md bg-alerte-doux px-0.5 font-semibold text-texte underline decoration-alerte decoration-2 underline-offset-2">
                {s.texte}
              </mark>
            ) : (
              <span key={i}>{s.texte}</span>
            ),
          )}
        </p>
      ) : (
        <p className="text-doux">{t("La liste des ingrédients n'a pas encore été saisie pour ce produit.")}</p>
      )}
      {/* Allergènes alimentaires : sans objet pour un cosmétique (voir « Parfums allergisants »). */}
      {produit.famille !== "beaute" && <dl className="grid gap-2 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">{t("Allergènes :")}</dt>
          <dd>{produit.allergenes.length ? produit.allergenes.map((a) => t(nomAllergene(a))).join(", ") : produit.ingredients ? t("aucun déclaré") : t("inconnus")}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">{t("Peut contenir :")}</dt>
          <dd>{produit.traces.length ? produit.traces.map((a) => t(nomAllergene(a))).join(", ") : t("aucune trace signalée")}</dd>
        </div>
      </dl>}
    </div>
  );
}
