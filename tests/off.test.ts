import { describe, expect, it } from "vitest";
import { cleGs1Valide } from "@/lib/codebarre";
import { lireAnalyse, normaliserAdditif, normaliserProduit } from "@/lib/off";
import { lignesNutrition } from "@/lib/nutrition";
import { resumerProduit } from "@/lib/resume";
import { NUTELLA_BRUT, nutella } from "./fixtures";

describe("normalisation Open Food Facts", () => {
  it("lit les champs principaux et l'ancien nom du Green-Score", () => {
    const p = nutella();
    expect(p).toMatchObject({ nom: "Nutella", marque: "Ferrero", nutriScore: "e", nova: 4, greenScore: "d", pour: "100g" });
    expect(p.majOff).toBe("2026-10-02T17:52:32.000Z");
  });

  it("préfère environmental_score_grade quand il existe", () => {
    const p = normaliserProduit({ ...NUTELLA_BRUT, environmental_score_grade: "a-plus" }, "x");
    expect(p.greenScore).toBe("a-plus");
  });

  it("gère les valeurs absentes ou inattendues", () => {
    const p = normaliserProduit({ code: "123", nutriscore_grade: "unknown", nova_group: "", environmental_score_grade: "not-applicable" }, "123");
    expect(p).toMatchObject({ nom: null, nutriScore: null, nova: null, greenScore: null, allergenes: [] });
  });

  it("traduit ingredients_analysis_tags", () => {
    expect(lireAnalyse(["en:palm-oil-free", "en:maybe-vegan", "en:vegetarian-status-unknown"])).toEqual({
      vegan: "peut-etre",
      vegetarien: "inconnu",
      huileDePalme: "non",
    });
  });

  it("lit une fiche additif de la taxonomie (réponse réelle)", () => {
    const f = normaliserAdditif("en:e250", {
      additives_classes: { en: "en:preservative" },
      efsa_evaluation_date: { en: "2017/06/15" },
      efsa_evaluation_overexposure_risk: { en: "en:high" },
      efsa_evaluation_url: { en: "https://zenodo.org/record/1252752/files/EFSAOutputs_KJ_2018.xlsx" },
      name: { en: "E250 - Sodium nitrite", fr: "E250 - Nitrite de sodium" },
    });
    expect(f).toMatchObject({ nom: "E250 - Nitrite de sodium", fonctions: ["conservateur"], evaluation: { risque: "eleve", date: "2017/06/15" } });
    expect(normaliserAdditif("en:e999", undefined)).toEqual({ tag: "en:e999", nom: "E999", fonctions: [], evaluation: null });
  });
});

describe("clé de contrôle des codes-barres", () => {
  it("valide EAN-13, EAN-8 et UPC-A", () => {
    expect(cleGs1Valide("3017624010701")).toBe(true);
    expect(cleGs1Valide("3017624010702")).toBe(false);
    expect(cleGs1Valide("96385074")).toBe(true);
    expect(cleGs1Valide("036000291452")).toBe(true);
    expect(cleGs1Valide("12345")).toBe(false);
  });
});

describe("résumé et nutrition", () => {
  it("résume en une phrase", () => {
    expect(resumerProduit(nutella())).toBe("Produit ultra-transformé, riche en sucres et matières grasses, sans additif.");
    const p = { ...nutella(), additifs: ["en:e322", "en:e471", "en:e500"] };
    expect(resumerProduit(p)).toBe("Produit ultra-transformé, riche en sucres et matières grasses, contient 3 additifs.");
  });

  it("n'affirme rien sur les additifs sans liste d'ingrédients", () => {
    const p = { ...nutella(), ingredients: null, nova: null, niveaux: {}, nutriments: {} };
    expect(resumerProduit(p)).toBe("Informations encore incomplètes pour ce produit.");
  });

  it("calcule les niveaux quand Open Food Facts ne les fournit pas (boisson)", () => {
    const lignes = lignesNutrition({ nutriments: { sucres: 10.6, sel: 0.01 }, niveaux: {}, boisson: true });
    expect(lignes.find((l) => l.cle === "sugars")?.niveau).toBe("moderate");
    expect(lignes.find((l) => l.cle === "salt")?.niveau).toBe("low");
    const solide = lignesNutrition({ nutriments: { sucres: 10.6 }, niveaux: {}, boisson: false });
    expect(solide.find((l) => l.cle === "sugars")?.niveau).toBe("moderate");
    expect(lignesNutrition({ nutriments: { sucres: 23 }, niveaux: {}, boisson: false }).find((l) => l.cle === "sugars")?.niveau).toBe("high");
  });
});
