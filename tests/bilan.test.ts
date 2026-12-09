import { describe, expect, it } from "vitest";
import { bilanListe } from "@/lib/bilan";

describe("bilanListe", () => {
  it("compte les notes et repère les produits à remplacer", () => {
    const b = bilanListe([
      { code: "1", nom: "A", nutriScore: "a", nova: 1 },
      { code: "2", nom: "B", nutriScore: "e", nova: 4 },
      { code: "3", nom: "C", nutriScore: null, nova: 4 },
      { code: "4", nom: "Gel douche", nutriScore: null, nova: null, famille: "beaute" },
    ]);
    expect(b.total).toBe(3);
    expect(b.nutri).toMatchObject({ a: 1, e: 1, inconnu: 1 });
    expect(b.nova).toMatchObject({ 1: 1, 4: 2 });
    expect(b.moyenneNutri).toBe("c"); // (0 + 4) / 2 = 2 → C
    expect(b.aRemplacer.map((p) => p.code)).toEqual(["2", "3"]);
  });

  it("gère une liste sans produit noté", () => {
    expect(bilanListe([]).moyenneNutri).toBeNull();
  });
});
