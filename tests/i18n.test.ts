import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { creerTraducteur, enumererListe, pluriel, tFr } from "@/lib/i18n";
import en from "@/lib/i18n/en";
import ar from "@/lib/i18n/ar";
import { analyserProduit, CRITERES_PAR_DEFAUT } from "@/lib/preferences";
import { resumerProduit } from "@/lib/resume";
import { libelleEcheance } from "@/lib/peremption";

const tEn = creerTraducteur("en", en);
const tAr = creerTraducteur("ar", ar);

describe("traducteur", () => {
  it("remplit les variables et retombe sur le français si la phrase manque", () => {
    expect(tFr("Produit {code}", { code: "123" })).toBe("Produit 123");
    expect(tEn("Produit {code}", { code: "123" })).toBe("Product 123");
    expect(tEn("Phrase absente du dictionnaire")).toBe("Phrase absente du dictionnaire");
    expect(tAr.dir).toBe("rtl");
  });

  it("accorde au pluriel selon la langue", () => {
    expect(pluriel(tFr, 0, "{n} jeté", "{n} jetés")).toBe("0 jeté");
    expect(pluriel(tEn, 1, "{n} jeté", "{n} jetés")).toBe("1 thrown away");
    expect(pluriel(tEn, 3, "contient {n} additif", "contient {n} additifs")).toBe("contains 3 additives");
  });

  it("énumère avec la conjonction de la langue", () => {
    expect(enumererListe(tFr, ["a", "b", "c"])).toBe("a, b et c");
    expect(enumererListe(tEn, ["a", "b"])).toBe("a and b");
  });
});

describe("textes calculés traduits", () => {
  const produit = {
    nova: 4 as const,
    niveaux: { sugars: "high" as const, fat: "high" as const },
    nutriments: {},
    boisson: false,
    additifs: ["en:e322"],
    ingredients: "sucre, huile",
    allergenes: ["en:milk"],
    traces: [],
    analyse: { vegan: "non" as const, vegetarien: "oui" as const, huileDePalme: "non" as const },
  };

  it("résumé en français (inchangé), en anglais et en arabe", () => {
    expect(resumerProduit(produit)).toBe("Produit ultra-transformé, riche en sucres et matières grasses, contient 1 additif.");
    expect(resumerProduit(produit, tEn)).toBe("Ultra-processed product, high in sugars and fat, contains 1 additive.");
    expect(resumerProduit(produit, tAr)).toContain("منتج فائق التصنيع");
  });

  it("verdict : l'article en français, le nom traduit ailleurs", () => {
    const criteres = { ...CRITERES_PAR_DEFAUT, allergies: ["en:milk"] };
    expect(analyserProduit(produit, criteres).titre).toBe("Attention : contient du lait");
    expect(analyserProduit(produit, criteres, tEn).titre).toBe("Warning: contains milk");
  });

  it("échéances", () => {
    expect(libelleEcheance({ date: "2026-12-12" }, "2026-12-09", tEn)).toBe("in 3 days");
    expect(libelleEcheance({ date: "2026-12-08" }, "2026-12-09", tAr)).toBe("انتهى أمس");
  });
});

describe("dictionnaires", () => {
  const variables = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  // Le français peut utiliser des variables propres à sa grammaire (« du lait ») ; les autres langues, le nom.
  const propresAuFrancais = new Set(["article", "de"]);

  it.each([
    ["anglais", en],
    ["arabe", ar],
  ])("%s : mêmes variables que le français, pas de traduction vide", (_, dico) => {
    for (const [fr, trad] of Object.entries(dico)) {
      expect(trad.trim(), fr).not.toBe("");
      const attendues = variables(fr).filter((v) => !propresAuFrancais.has(v));
      for (const v of variables(trad)) expect(attendues.includes(v) || (v === "nom" && /\{(article|de)\}/.test(fr)), `${fr} → ${trad}`).toBe(true);
    }
  });

  it("chaque texte passé à t(…) dans le code est traduit en anglais et en arabe", () => {
    // Noms propres et marques : identiques dans toutes les langues.
    const inchanges = new Set(["Courses +", "Code Commun", "Open Food Facts", "Open Beauty Facts", "Open Prices", "Open Database License", "ODbL", "Nutri-Score", "NOVA", "Green-Score", "A+", "Nutri", "Nutri-Score {nutri}. NOVA {nova}. Green-Score {green}."]);
    const fichiers = ["components", "lib"].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f))).filter((f) => f !== join("lib", "i18n.ts"));
    const manquants: string[] = [];
    for (const f of fichiers) {
      const source = readFileSync(f, "utf8");
      for (const m of source.matchAll(/\b(?:t|fr)\(\s*"((?:[^"\\]|\\.)*)"/g)) {
        const cle = JSON.parse(`"${m[1]}"`) as string;
        if (inchanges.has(cle)) continue;
        if (!(cle in en) || !(cle in ar)) manquants.push(`${f} : ${cle}`);
      }
    }
    expect(manquants).toEqual([]);
  });
});

describe("données produit traduites par la communauté", () => {
  it("lit les noms et ingrédients anglais et arabes, et les affiche selon la langue", async () => {
    const { lireTraductions } = await import("@/lib/off");
    const { nomDansLaLangue, ingredientsDansLaLangue } = await import("@/lib/i18n");
    const traductions = lireTraductions({ product_name_en: "Hazelnut spread", ingredients_text_ar: "سكر، زيت النخيل", product_name_ar: "" });
    expect(traductions).toEqual({ en: { nom: "Hazelnut spread" }, ar: { ingredients: "سكر، زيت النخيل" } });
    const p = { nom: "Pâte à tartiner", ingredients: "Sucre, huile de palme", traductions };
    expect(nomDansLaLangue(p, tEn)).toBe("Hazelnut spread");
    expect(nomDansLaLangue(p, tAr)).toBe("Pâte à tartiner");
    expect(nomDansLaLangue(p, tFr)).toBe("Pâte à tartiner");
    expect(ingredientsDansLaLangue(p, tAr)).toBe("سكر، زيت النخيل");
    expect(ingredientsDansLaLangue(p, tEn)).toBe("Sucre, huile de palme");
    expect(lireTraductions({})).toBeUndefined();
  });
});
