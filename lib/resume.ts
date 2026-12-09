/**
 * Phrase de résumé affichée sur la carte résultat, par exemple :
 * « Produit ultra-transformé, riche en sucres, contient 3 additifs. »
 * Ton factuel : on décrit, on ne juge pas.
 */
import { calculerNiveau, type NutrimentRepere } from "./nutrition";
import { enumererListe, pluriel, tFr, type Traducteur } from "./i18n";
import type { Produit } from "./types";

// i18n : valeurs traduites à l'affichage
const TRANSFORMATION: Record<number, string> = {
  1: "Produit brut ou peu transformé",
  2: "Ingrédient culinaire transformé",
  3: "Produit transformé",
  4: "Produit ultra-transformé",
};

// i18n : valeurs traduites à l'affichage
const RICHE_EN: Record<NutrimentRepere, string> = {
  sugars: "sucres",
  salt: "sel",
  fat: "matières grasses",
  "saturated-fat": "graisses saturées",
};

const CHAMP: Record<NutrimentRepere, keyof Produit["nutriments"]> = {
  sugars: "sucres",
  salt: "sel",
  fat: "matieresGrasses",
  "saturated-fat": "acidesGrasSatures",
};

/** Liste française : « a », « a et b », « a, b et c ». */
export function enumerer(elements: string[]): string {
  if (elements.length <= 1) return elements.join("");
  return `${elements.slice(0, -1).join(", ")} et ${elements[elements.length - 1]}`;
}

export function resumerProduit(
  p: Pick<Produit, "nova" | "niveaux" | "nutriments" | "boisson" | "additifs" | "ingredients">,
  t: Traducteur = tFr,
): string {
  const morceaux: string[] = [];
  if (p.nova) morceaux.push(t(TRANSFORMATION[p.nova]));

  // Nutriments « élevés » (graisses saturées omises si les matières grasses le sont déjà).
  const eleves = (["sugars", "salt", "fat", "saturated-fat"] as NutrimentRepere[]).filter((n) => {
    const v = p.nutriments[CHAMP[n]];
    const niveau = p.niveaux[n] ?? (v !== undefined ? calculerNiveau(n, v, p.boisson) : undefined);
    return niveau === "high";
  });
  const affiches = eleves.includes("fat") ? eleves.filter((n) => n !== "saturated-fat") : eleves;
  if (affiches.length) morceaux.push(t("riche en {liste}", { liste: enumererListe(t, affiches.map((n) => t(RICHE_EN[n]))) }));

  // Additifs : seulement si la liste d'ingrédients est connue, sinon on ne peut rien affirmer.
  if (p.ingredients) {
    const n = p.additifs.length;
    morceaux.push(n === 0 ? t("sans additif") : pluriel(t, n, "contient {n} additif", "contient {n} additifs"));
  }

  if (morceaux.length === 0) return t("Informations encore incomplètes pour ce produit.");
  const phrase = morceaux.join(t.langue === "ar" ? "، " : ", ");
  return phrase.charAt(0).toUpperCase() + phrase.slice(1) + ".";
}
