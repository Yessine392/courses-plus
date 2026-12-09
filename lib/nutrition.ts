/**
 * Repères « faible / modéré / élevé » pour 100 g ou 100 ml.
 * Ce sont les seuils officiels britanniques (FSA, étiquetage « feux tricolores »),
 * ceux qu'utilise Open Food Facts pour calculer `nutrient_levels`.
 * On privilégie toujours la valeur fournie par Open Food Facts ;
 * le calcul local ne sert que lorsqu'elle manque.
 */
import type { Niveau, Produit } from "./types";

export type NutrimentRepere = "fat" | "saturated-fat" | "sugars" | "salt";

interface Seuils {
  faible: number; // ≤ faible → « faible »
  eleve: number; // > eleve → « élevé »
}

export const SEUILS_SOLIDES: Record<NutrimentRepere, Seuils> = {
  fat: { faible: 3, eleve: 17.5 },
  "saturated-fat": { faible: 1.5, eleve: 5 },
  sugars: { faible: 5, eleve: 22.5 },
  salt: { faible: 0.3, eleve: 1.5 },
};

export const SEUILS_BOISSONS: Record<NutrimentRepere, Seuils> = {
  fat: { faible: 1.5, eleve: 8.75 },
  "saturated-fat": { faible: 0.75, eleve: 2.5 },
  sugars: { faible: 2.5, eleve: 11.25 },
  salt: { faible: 0.3, eleve: 0.75 },
};

export function calculerNiveau(nutriment: NutrimentRepere, valeur: number, boisson: boolean): Niveau {
  const s = (boisson ? SEUILS_BOISSONS : SEUILS_SOLIDES)[nutriment];
  if (valeur <= s.faible) return "low";
  if (valeur > s.eleve) return "high";
  return "moderate";
}

// i18n : valeurs traduites à l'affichage
export const LIBELLE_NIVEAU: Record<Niveau, string> = {
  low: "Faible",
  moderate: "Modéré",
  high: "Élevé",
};

export interface LigneNutrition {
  cle: string;
  libelle: string;
  valeur: number | undefined;
  unite: "g" | "kcal";
  niveau: Niveau | null;
  /** Remplissage de la barre entre 0 et 1 (le seuil « élevé » correspond aux 2/3). */
  remplissage: number;
}

// i18n(libelle) : libellés traduits à l'affichage
const CORRESPONDANCE: { cle: string; libelle: string; champ: keyof Produit["nutriments"]; repere?: NutrimentRepere; unite: "g" | "kcal" }[] = [
  { cle: "energie", libelle: "Énergie", champ: "energieKcal", unite: "kcal" },
  { cle: "fat", libelle: "Matières grasses", champ: "matieresGrasses", repere: "fat", unite: "g" },
  { cle: "saturated-fat", libelle: "dont acides gras saturés", champ: "acidesGrasSatures", repere: "saturated-fat", unite: "g" },
  { cle: "glucides", libelle: "Glucides", champ: "glucides", unite: "g" },
  { cle: "sugars", libelle: "dont sucres", champ: "sucres", repere: "sugars", unite: "g" },
  { cle: "fibres", libelle: "Fibres", champ: "fibres", unite: "g" },
  { cle: "proteines", libelle: "Protéines", champ: "proteines", unite: "g" },
  { cle: "salt", libelle: "Sel", champ: "sel", repere: "salt", unite: "g" },
];

/** Prépare les lignes du tableau nutritionnel avec niveaux et barres. */
export function lignesNutrition(p: Pick<Produit, "nutriments" | "niveaux" | "boisson">): LigneNutrition[] {
  return CORRESPONDANCE.map(({ cle, libelle, champ, repere, unite }) => {
    const valeur = p.nutriments[champ];
    let niveau: Niveau | null = null;
    let remplissage = 0;
    if (repere && valeur !== undefined) {
      niveau = p.niveaux[repere] ?? calculerNiveau(repere, valeur, p.boisson);
      const eleve = (p.boisson ? SEUILS_BOISSONS : SEUILS_SOLIDES)[repere].eleve;
      remplissage = Math.min(1, valeur / (eleve * 1.5));
    } else if (valeur !== undefined) {
      // Sans repère officiel : barre neutre, proportionnelle (énergie sur 900 kcal, le reste sur 100 g).
      remplissage = Math.min(1, valeur / (unite === "kcal" ? 900 : 100));
    }
    return { cle, libelle, valeur, unite, niveau, remplissage };
  });
}

/** Formate un nombre dans la langue choisie (virgule en français, 1 décimale au plus). */
export function formaterNombre(v: number, locale = "fr-FR"): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: v < 1 ? 2 : 1 }).format(v);
}
