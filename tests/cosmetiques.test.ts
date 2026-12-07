import { describe, expect, it } from "vitest";
import { parfumsAllergisants, resumerCosmetique } from "@/lib/cosmetiques";

describe("parfumsAllergisants", () => {
  it("repère les parfums déclarés dans la liste INCI", () => {
    const r = parfumsAllergisants("AQUA, GLYCERIN, PARFUM, LIMONENE, LINALOOL, HEXYL CINNAMAL, CITRONELLOL.");
    expect(r.map((p) => p.inci)).toEqual(["citronellol", "hexyl cinnamal", "limonene", "linalool"]);
  });

  it("ne compte pas « cinnamal » seul quand il fait partie d'un autre nom", () => {
    expect(parfumsAllergisants("Amyl Cinnamal").map((p) => p.inci)).toEqual(["amyl cinnamal"]);
    expect(parfumsAllergisants("cinnamal, amyl cinnamal").map((p) => p.inci)).toEqual(["amyl cinnamal", "cinnamal"]);
  });

  it("renvoie une liste vide sans ingrédients", () => {
    expect(parfumsAllergisants(null)).toEqual([]);
    expect(parfumsAllergisants("Aqua, Sodium Laureth Sulfate")).toEqual([]);
  });
});

describe("resumerCosmetique", () => {
  it("compte les parfums allergisants", () => {
    expect(resumerCosmetique("Aqua, Limonene")).toBe("Produit cosmétique, contient 1 parfum allergisant déclaré.");
    expect(resumerCosmetique(null)).toContain("non renseignée");
  });
});
