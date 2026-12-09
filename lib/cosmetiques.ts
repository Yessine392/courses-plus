/**
 * Cosmétiques (Open Beauty Facts) : repérage des parfums allergisants.
 *
 * Liste : les 26 substances parfumantes allergisantes dont la mention est
 * obligatoire dans la liste des ingrédients (INCI) au-delà d'un seuil
 * (règlement (CE) n° 1223/2009, annexe III). On les cherche dans le texte
 * des ingrédients : c'est une aide, l'étiquette du produit fait foi.
 */
import { pluriel, tFr, type Traducteur } from "./i18n";
export const PARFUMS_ALLERGISANTS: { inci: string; nom: string }[] = [
  { inci: "amyl cinnamal", nom: "Amyl cinnamal" },
  { inci: "amylcinnamyl alcohol", nom: "Alcool amylcinnamylique" },
  { inci: "anise alcohol", nom: "Alcool anisique" },
  { inci: "benzyl alcohol", nom: "Alcool benzylique" },
  { inci: "benzyl benzoate", nom: "Benzoate de benzyle" },
  { inci: "benzyl cinnamate", nom: "Cinnamate de benzyle" },
  { inci: "benzyl salicylate", nom: "Salicylate de benzyle" },
  { inci: "butylphenyl methylpropional", nom: "Butylphenyl methylpropional (lilial)" },
  { inci: "cinnamal", nom: "Cinnamal" },
  { inci: "cinnamyl alcohol", nom: "Alcool cinnamylique" },
  { inci: "citral", nom: "Citral" },
  { inci: "citronellol", nom: "Citronellol" },
  { inci: "coumarin", nom: "Coumarine" },
  { inci: "eugenol", nom: "Eugénol" },
  { inci: "evernia furfuracea", nom: "Extrait de mousse d'arbre" },
  { inci: "evernia prunastri", nom: "Extrait de mousse de chêne" },
  { inci: "farnesol", nom: "Farnésol" },
  { inci: "geraniol", nom: "Géraniol" },
  { inci: "hexyl cinnamal", nom: "Hexyl cinnamal" },
  { inci: "hydroxycitronellal", nom: "Hydroxycitronellal" },
  { inci: "hydroxyisohexyl 3-cyclohexene carboxaldehyde", nom: "Lyral (HICC)" },
  { inci: "isoeugenol", nom: "Isoeugénol" },
  { inci: "alpha-isomethyl ionone", nom: "Alpha-isométhyl ionone" },
  { inci: "limonene", nom: "Limonène" },
  { inci: "linalool", nom: "Linalol" },
  { inci: "methyl 2-octynoate", nom: "Méthyl heptine carbonate" },
];

const normaliser = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, " ");

/** Parfums allergisants présents dans le texte des ingrédients (sans doublon, dans l'ordre de la liste). */
export function parfumsAllergisants(ingredients: string | null | undefined): { inci: string; nom: string }[] {
  if (!ingredients) return [];
  const texte = ` ${normaliser(ingredients)} `;
  return PARFUMS_ALLERGISANTS.filter(({ inci }) => {
    // « cinnamal » ne doit pas être compté dans « amyl cinnamal » ou « hexyl cinnamal », etc.
    const motif = new RegExp(`(?<![a-z0-9-])${normaliser(inci).trim().replace(/ /g, " ")}(?![a-z0-9-])`, "g");
    const occurrences = [...texte.matchAll(motif)].filter((m) => {
      const avant = texte.slice(0, m.index).trimEnd();
      return !(inci === "cinnamal" && /(amyl|hexyl)$/.test(avant)) && !(inci === "cinnamyl alcohol" && /amyl$/.test(avant));
    });
    return occurrences.length > 0;
  });
}

/** Phrase de résumé d'un cosmétique (ton factuel, comme pour l'alimentaire). */
export function resumerCosmetique(ingredients: string | null | undefined, t: Traducteur = tFr): string {
  if (!ingredients) return t("Produit cosmétique. Liste des ingrédients non renseignée.");
  const n = parfumsAllergisants(ingredients).length;
  if (n === 0) return t("Produit cosmétique, sans parfum allergisant déclaré dans ses ingrédients.");
  return pluriel(t, n, "Produit cosmétique, contient {n} parfum allergisant déclaré.", "Produit cosmétique, contient {n} parfums allergisants déclarés.");
}
