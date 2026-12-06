import { describe, expect, it } from "vitest";
import { analyserProduit, CRITERES_PAR_DEFAUT, type Criteres } from "@/lib/preferences";
import { nutella } from "./fixtures";

const avec = (c: Partial<Criteres>): Criteres => ({ ...CRITERES_PAR_DEFAUT, ...c });

describe("analyse selon Mes critères", () => {
  it("sans critère, ne juge pas", () => {
    expect(analyserProduit(nutella(), CRITERES_PAR_DEFAUT).statut).toBe("sans-criteres");
  });

  it("signale un allergène présent", () => {
    const v = analyserProduit(nutella(), avec({ allergies: ["en:nuts"] }));
    expect(v.statut).toBe("attention");
    expect(v.titre).toBe("Attention : contient des fruits à coque");
  });

  it("signale les traces quand l'option est active", () => {
    const v = analyserProduit(nutella(), avec({ allergies: ["en:soybeans"] }));
    expect(v.statut).toBe("attention");
    expect(v.alertes[0]).toEqual({ gravite: "traces", message: "Peut contenir des traces de soja" });
  });

  it("ignore les traces quand l'option est désactivée", () => {
    const v = analyserProduit(nutella(), avec({ allergies: ["en:soybeans"], prendreEnCompteTraces: false }));
    expect(v.statut).toBe("compatible");
  });

  it("dit « Contient du lait » pour une allergie au lait présente", () => {
    const p = { ...nutella(), allergenes: ["en:milk"] };
    expect(analyserProduit(p, avec({ allergies: ["en:milk"] })).titre).toBe("Attention : contient du lait");
  });

  it("traite « sans gluten » comme une allergie au gluten", () => {
    const p = { ...nutella(), allergenes: ["en:gluten"] };
    expect(analyserProduit(p, avec({ sansGluten: true })).statut).toBe("attention");
    expect(analyserProduit(nutella(), avec({ sansGluten: true })).statut).toBe("compatible");
  });

  it("détecte huile de palme, non-végan et NOVA 4", () => {
    const v = analyserProduit(nutella(), avec({ sansHuileDePalme: true, vegan: true, eviterUltraTransformes: true }));
    expect(v.alertes.map((a) => a.message)).toEqual([
      "Non végan",
      "Contient de l'huile de palme",
      "Produit ultra-transformé (NOVA 4)",
    ]);
  });

  it("végétarien compatible", () => {
    expect(analyserProduit(nutella(), avec({ vegetarien: true })).statut).toBe("compatible");
  });

  it("signale un additif à éviter", () => {
    const p = { ...nutella(), additifs: ["en:e322", "en:e250"] };
    const v = analyserProduit(p, avec({ additifsEvites: ["en:e250"] }));
    expect(v.titre).toBe("Attention : contient l'additif E250");
  });

  it("ne dit jamais « compatible » quand les données manquent", () => {
    const p = { ...nutella(), ingredients: null, allergenes: [], traces: [] };
    const v = analyserProduit(p, avec({ allergies: ["en:milk"] }));
    expect(v.statut).toBe("a-verifier");
    const inconnu = { ...nutella(), analyse: { vegan: "inconnu", vegetarien: "inconnu", huileDePalme: "inconnu" } as const };
    expect(analyserProduit(inconnu, avec({ vegan: true })).statut).toBe("a-verifier");
  });
});
