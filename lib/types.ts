/**
 * Types partagés de Courses +.
 * Le « Produit » est une version compacte et normalisée de la fiche
 * Open Food Facts : on ne transporte que ce que l'appli affiche.
 */

export type NoteNutri = "a" | "b" | "c" | "d" | "e";
export type NoteGreen = "a-plus" | "a" | "b" | "c" | "d" | "e" | "f";
export type GroupeNova = 1 | 2 | 3 | 4;
export type Niveau = "low" | "moderate" | "high";

/** Statut d'une information tirée de `ingredients_analysis_tags`. */
export type StatutAnalyse = "oui" | "non" | "peut-etre" | "inconnu";

export interface Nutriments100g {
  energieKcal?: number;
  matieresGrasses?: number;
  acidesGrasSatures?: number;
  glucides?: number;
  sucres?: number;
  fibres?: number;
  proteines?: number;
  sel?: number;
}

/** Base d'origine : Open Food Facts (aliment) ou Open Beauty Facts (cosmétique). */
export type Famille = "aliment" | "beaute";

export interface Produit {
  code: string;
  /** Absent sur les fiches enregistrées avant la v2 : on considère alors « aliment ». */
  famille?: Famille;
  nom: string | null;
  marque: string | null;
  quantite: string | null;
  image: string | null;
  imagePetite: string | null;
  nutriScore: NoteNutri | null;
  nova: GroupeNova | null;
  greenScore: NoteGreen | null;
  ingredients: string | null;
  /** Nom et ingrédients saisis dans d'autres langues sur Open Food Facts. */
  traductions?: Partial<Record<"en" | "ar", { nom?: string; ingredients?: string }>>;
  allergenes: string[]; // ex. "en:milk"
  traces: string[];
  additifs: string[]; // ex. "en:e322"
  labels: string[]; // ex. "en:organic"
  origine: string | null;
  lieuxFabrication: string | null;
  categories: string[]; // de la plus générale à la plus précise
  niveaux: Partial<Record<"fat" | "saturated-fat" | "sugars" | "salt", Niveau>>;
  nutriments: Nutriments100g;
  /** "100g" ou "100ml" : les repères diffèrent pour les boissons. */
  pour: "100g" | "100ml";
  boisson: boolean;
  analyse: {
    vegan: StatutAnalyse;
    vegetarien: StatutAnalyse;
    huileDePalme: StatutAnalyse; // "oui" = contient de l'huile de palme
  };
  /** Date de dernière modification sur Open Food Facts (ISO). */
  majOff: string | null;
  /** Date à laquelle Courses + a lu la fiche (ISO). */
  luLe: string;
}

/** Réponse de notre route /api/produit/[code]. */
export type ReponseProduit =
  | { statut: "trouve"; produit: Produit }
  | { statut: "inconnu"; code: string }
  | { statut: "erreur"; message: string; temporaire: boolean };

/** Candidat à une alternative (version allégée). */
export interface Candidat {
  code: string;
  nom: string;
  marque: string | null;
  imagePetite: string | null;
  nutriScore: NoteNutri | null;
  nova: GroupeNova | null;
  greenScore: NoteGreen | null;
  allergenes: string[];
  traces: string[];
  additifs: string[];
  analyse: Produit["analyse"];
  ingredientsConnus: boolean;
}

export interface FicheAdditif {
  tag: string; // "en:e322"
  nom: string; // "E322 - Lécithines"
  /** Nom en anglais / arabe quand la taxonomie le fournit. */
  nomsTraduits?: { en?: string; ar?: string };
  fonctions: string[]; // en français
  evaluation: {
    risque: "eleve" | "modere" | "aucun" | null;
    date: string | null;
    url: string | null;
    titre: string | null;
    groupes95e: string[]; // groupes dont l'exposition (95e percentile) dépasse la DJA
  } | null;
}

/** Prix relevé par la communauté (Open Prices). */
export interface PrixReleve {
  prix: number;
  devise: string; // ex. "EUR"
  date: string; // AAAA-MM-JJ
  promo: boolean;
  magasin: string | null;
  ville: string | null;
  pays: string | null; // code ISO, ex. "FR"
  enLigne: boolean;
}
