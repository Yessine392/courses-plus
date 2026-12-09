/** Libellés français des labels les plus courants (tags Open Food Facts). */
import { joliTag } from "./allergenes";

// i18n : valeurs traduites à l'affichage
const LABELS: Record<string, string> = {
  "en:organic": "Bio",
  "en:eu-organic": "Bio européen",
  "fr:ab-agriculture-biologique": "AB Agriculture biologique",
  "en:fair-trade": "Commerce équitable",
  "en:no-gluten": "Sans gluten",
  "en:vegan": "Végan",
  "en:vegetarian": "Végétarien",
  "en:no-added-sugar": "Sans sucres ajoutés",
  "en:no-preservatives": "Sans conservateurs",
  "en:no-colorings": "Sans colorants",
  "en:no-artificial-flavors": "Sans arômes artificiels",
  "en:no-palm-oil": "Sans huile de palme",
  "en:made-in-france": "Fabriqué en France",
  "fr:label-rouge": "Label Rouge",
  "en:pdo": "AOP",
  "en:pgi": "IGP",
  "en:msc-sustainable-fishing": "Pêche durable MSC",
  "en:asc": "Aquaculture responsable ASC",
  "en:rainforest-alliance": "Rainforest Alliance",
  "en:max-havelaar": "Max Havelaar",
  "fr:bleu-blanc-coeur": "Bleu-Blanc-Cœur",
  "en:free-range": "Plein air",
  "en:halal": "Halal",
  "en:kosher": "Casher",
};

/** Labels sans intérêt pour l'utilisateur (logos d'emballage, mentions techniques). */
const IGNORES = new Set(["en:green-dot", "en:nutriscore", "en:triman", "en:recyclable-materials", "en:nutriscore-grade-a", "en:nutriscore-grade-b", "en:nutriscore-grade-c", "en:nutriscore-grade-d", "en:nutriscore-grade-e"]);

export function labelsLisibles(tags: string[]): string[] {
  return [...new Set(tags.filter((t) => !IGNORES.has(t) && !t.startsWith("en:nutriscore")).map((t) => LABELS[t] ?? joliTag(t)))];
}
