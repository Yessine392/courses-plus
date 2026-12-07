import { describe, expect, it } from "vitest";
import { nomAllergene, segmenterIngredients } from "@/lib/allergenes";

const surlignes = (texte: string, tags: string[]) =>
  segmenterIngredients(texte, tags).filter((s) => s.allergene).map((s) => s.texte);

describe("détection des allergènes dans les ingrédients", () => {
  it("surligne les allergènes déclarés, au pluriel comme au singulier", () => {
    expect(surlignes("Sucre, noisettes 13%, lait écrémé en poudre", ["en:nuts", "en:milk"])).toEqual(["noisettes", "lait"]);
  });

  it("reconnaît les mots marqués par Open Food Facts avec des underscores, sans les afficher", () => {
    const seg = segmenterIngredients("émulsifiant : lécithines de _soja_", []);
    expect(seg.map((s) => s.texte).join("")).toBe("émulsifiant : lécithines de soja");
    expect(seg.find((s) => s.allergene)?.texte).toBe("soja");
  });

  it("est insensible à la casse et aux accents usuels", () => {
    expect(surlignes("FARINE DE BLÉ, Œufs frais", ["en:gluten", "en:eggs"])).toEqual(["BLÉ", "Œufs"]);
  });

  it("ne surligne pas un mot qui contient seulement la racine (laitue)", () => {
    expect(surlignes("laitue, lait", ["en:milk"])).toEqual(["lait"]);
  });

  it("ne surligne rien sans allergène", () => {
    expect(segmenterIngredients("eau, sel", [])).toEqual([{ texte: "eau, sel", allergene: false }]);
  });

  it("donne un nom lisible même pour un tag inconnu", () => {
    expect(nomAllergene("en:milk")).toBe("Lait");
    expect(nomAllergene("en:kiwi-fruit")).toBe("Kiwi fruit");
  });
});

describe("ingrédients en anglais", () => {
  it("surligne aussi les allergènes écrits en anglais", () => {
    expect(surlignes("sugar, palm oil, hazelnuts, skimmed milk powder, lecithins (soya)", ["en:nuts", "en:milk", "en:soybeans"])).toEqual([
      "hazelnuts",
      "milk",
      "soya",
    ]);
  });
});
