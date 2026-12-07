/** Liste d'ingrédients avec les allergènes surlignés (et soulignés : pas seulement la couleur). */
import { nomAllergene, segmenterIngredients } from "@/lib/allergenes";
import type { Produit } from "@/lib/types";

export function Ingredients({ produit }: { produit: Produit }) {
  const tags = [...produit.allergenes, ...produit.traces];
  return (
    <div className="space-y-3 text-[0.95rem] leading-relaxed">
      {produit.ingredients ? (
        <p>
          {segmenterIngredients(produit.ingredients, tags).map((s, i) =>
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
        <p className="text-doux">La liste des ingrédients n&apos;a pas encore été saisie pour ce produit.</p>
      )}
      {/* Allergènes alimentaires : sans objet pour un cosmétique (voir « Parfums allergisants »). */}
      {produit.famille !== "beaute" && <dl className="grid gap-2 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">Allergènes :</dt>
          <dd>{produit.allergenes.length ? produit.allergenes.map(nomAllergene).join(", ") : produit.ingredients ? "aucun déclaré" : "inconnus"}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">Peut contenir :</dt>
          <dd>{produit.traces.length ? produit.traces.map(nomAllergene).join(", ") : "aucune trace signalée"}</dd>
        </div>
      </dl>}
    </div>
  );
}
