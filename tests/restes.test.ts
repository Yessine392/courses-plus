import { describe, expect, it } from "vitest";
import { famillesPour } from "@/lib/restes";

describe("idées pour finir les restes", () => {
  it("utilise les catégories Open Food Facts d'un produit scanné", () => {
    expect(famillesPour({ libelle: "Velouté nature", categories: ["en:dairies", "en:fermented-milk-products", "en:yogurts"] }).map((f) => f.cle)).toEqual([
      "yaourt",
    ]);
  });

  it("utilise les mots du nom pour un article saisi à la main", () => {
    expect(famillesPour({ libelle: "Restes de poulet" }).map((f) => f.cle)).toEqual(["volaille", "plat"]);
    expect(famillesPour({ libelle: "Œufs bio" }).map((f) => f.cle)).toEqual(["oeufs"]);
    expect(famillesPour({ libelle: "Bananes" }).map((f) => f.cle)).toEqual(["banane"]);
    expect(famillesPour({ libelle: "Crème fraîche" })[0].cle).toBe("creme");
  });

  it("propose des idées générales sinon", () => {
    expect(famillesPour({ libelle: "Truc mystère" })[0].cle).toBe("general");
  });
});
