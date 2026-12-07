import { describe, expect, it } from "vitest";
import { categoriesARechercher, choisirAlternatives, estMeilleur, meriteAlternatives } from "@/lib/alternatives";
import { CRITERES_PAR_DEFAUT } from "@/lib/preferences";
import { candidat, nutella } from "./fixtures";

const ref = { code: "1", nutriScore: "d" as const, nova: 4 as const };

describe("choix des alternatives", () => {
  it("ne propose des alternatives qu'aux produits moins bien notés", () => {
    expect(meriteAlternatives({ nutriScore: "e", nova: 2 })).toBe(true);
    expect(meriteAlternatives({ nutriScore: "a", nova: 4 })).toBe(true);
    expect(meriteAlternatives({ nutriScore: "b", nova: 3 })).toBe(false);
  });

  it("un candidat doit être meilleur sans être pire ailleurs", () => {
    expect(estMeilleur({ nutriScore: "b", nova: 4 }, ref)).toBe(true);
    expect(estMeilleur({ nutriScore: "d", nova: 3 }, ref)).toBe(true);
    expect(estMeilleur({ nutriScore: "d", nova: 4 }, ref)).toBe(false);
    expect(estMeilleur({ nutriScore: "e", nova: 1 }, ref)).toBe(false);
    expect(estMeilleur({ nutriScore: null, nova: 1 }, ref)).toBe(false);
    expect(estMeilleur({ nutriScore: "b", nova: 4 }, { nutriScore: "c", nova: 3 })).toBe(false);
  });

  it("classe par Nutri-Score, puis NOVA, puis Green-Score, et en garde 3", () => {
    const res = choisirAlternatives(
      ref,
      [
        candidat("10", { nutriScore: "c", nova: 3 }),
        candidat("11", { nutriScore: "a", nova: 4, greenScore: "c" }),
        candidat("12", { nutriScore: "a", nova: 4, greenScore: "a" }),
        candidat("13", { nutriScore: "a", nova: 3 }),
        candidat("14", { nutriScore: "e", nova: 1 }),
      ],
      CRITERES_PAR_DEFAUT,
    );
    expect(res.map((c) => c.code)).toEqual(["13", "12", "11"]);
  });

  it("exclut le produit lui-même et les doublons", () => {
    const res = choisirAlternatives(ref, [candidat("1", { nutriScore: "a" }), candidat("2", { nutriScore: "a" }), candidat("2", { nutriScore: "a" })], CRITERES_PAR_DEFAUT);
    expect(res.map((c) => c.code)).toEqual(["2"]);
  });

  it("écarte les candidats incompatibles avec les critères", () => {
    const res = choisirAlternatives(
      ref,
      [candidat("20", { nutriScore: "a", allergenes: ["en:milk"] }), candidat("21", { nutriScore: "b" })],
      { ...CRITERES_PAR_DEFAUT, allergies: ["en:milk"] },
    );
    expect(res.map((c) => c.code)).toEqual(["21"]);
  });

  it("cherche d'abord dans la catégorie la plus précise", () => {
    expect(categoriesARechercher(nutella().categories)).toEqual(["en:cocoa-and-hazelnuts-spreads", "en:chocolate-spreads"]);
  });
});

describe("candidats Search-a-licious", () => {
  it("lit le format Search-a-licious (marques en tableau, allergens/traces)", async () => {
    const { normaliserCandidat } = await import("@/lib/off");
    const c = normaliserCandidat({
      code: "3770008009653",
      brands: ["xx:Funkie"],
      product_name_fr: "La pâte à tartiner cacao noisette",
      nutriscore_grade: "d",
      nova_group: 3,
      environmental_score_grade: "c",
      allergens: ["en:nuts"],
      traces: ["en:milk"],
      ingredients_n: 6,
      ingredients_analysis_tags: ["en:palm-oil-free", "en:vegan", "en:vegetarian"],
    });
    expect(c).toMatchObject({ marque: "Funkie", nutriScore: "d", nova: 3, greenScore: "c", allergenes: ["en:nuts"], traces: ["en:milk"], ingredientsConnus: true });
  });

  it("ne recommande pas un produit sans ingrédients à une personne allergique", () => {
    const res = choisirAlternatives(ref, [candidat("30", { nutriScore: "a", ingredientsConnus: false }), candidat("31", { nutriScore: "b" })], {
      ...CRITERES_PAR_DEFAUT,
      allergies: ["en:milk"],
    });
    expect(res.map((c) => c.code)).toEqual(["31"]);
  });
});

describe("NOVA inconnu", () => {
  it("à Nutri-Score égal, un produit sans NOVA ne se fait pas « battre » par un NOVA connu", () => {
    expect(estMeilleur({ nutriScore: "e", nova: 4 }, { nutriScore: "e", nova: null })).toBe(false);
    expect(estMeilleur({ nutriScore: "d", nova: 3 }, { nutriScore: "e", nova: null })).toBe(true);
  });
});
