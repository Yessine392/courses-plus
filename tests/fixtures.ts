/** Données de test inspirées de réponses réelles d'Open Food Facts. */
import { normaliserProduit } from "@/lib/off";
import type { Candidat } from "@/lib/types";

/** Réponse v3 réelle (Nutella, 3017624010701), abrégée. */
export const NUTELLA_BRUT = {
  additives_tags: [],
  allergens_tags: ["en:nuts"],
  brands: "Ferrero",
  categories_hierarchy: ["en:breakfasts", "en:spreads", "en:sweet-spreads", "fr:pates-a-tartiner", "en:hazelnut-spreads", "en:chocolate-spreads", "en:cocoa-and-hazelnuts-spreads", "de:Other"],
  code: "3017624010701",
  ecoscore_grade: "d",
  image_front_small_url: "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_de.98.200.jpg",
  image_front_url: "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_de.98.400.jpg",
  ingredients_analysis_tags: ["en:palm-oil", "en:non-vegan", "en:vegetarian"],
  ingredients_text_fr: "Sucre, huile de palme, _NOISETTES_ 13%, _lait_ écrémé en poudre 8,7%, cacao maigre 7,4%, émulsifiants: lécithines [_soja_], vanilline.",
  labels_tags: ["en:no-gluten"],
  last_modified_t: 1790963552,
  nutrient_levels: { fat: "high", salt: "low", "saturated-fat": "high", sugars: "high" },
  nutriments: { "energy-kcal_100g": 539, fat_100g: 30.9, "saturated-fat_100g": 10.6, carbohydrates_100g: 57.5, sugars_100g: 56.3, proteins_100g: 6.3, salt_100g: 0.1075 },
  nutriscore_grade: "e",
  nova_group: 4,
  origins: "",
  product_name: "Nutella",
  quantity: "400.0 g",
  traces_tags: ["en:milk", "en:nuts", "en:soybeans"],
};

export const nutella = () => normaliserProduit(NUTELLA_BRUT, "3017624010701", new Date("2026-12-06T12:00:00Z"));

export function candidat(code: string, partiel: Partial<Candidat> = {}): Candidat {
  return {
    code,
    nom: `Produit ${code}`,
    marque: null,
    imagePetite: null,
    nutriScore: null,
    nova: null,
    greenScore: null,
    allergenes: [],
    traces: [],
    additifs: [],
    analyse: { vegan: "inconnu", vegetarien: "inconnu", huileDePalme: "inconnu" },
    ingredientsConnus: true,
    ...partiel,
  };
}
