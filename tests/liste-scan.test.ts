import { describe, expect, it } from "vitest";
import type { ArticleListe } from "@/lib/db";
import { articleCorrespondant } from "@/lib/liste-scan";

const article = (libelle: string, autres: Partial<ArticleListe> = {}): ArticleListe => ({
  id: libelle,
  libelle,
  coche: false,
  ajouteLe: "2026-12-09T10:00:00Z",
  ...autres,
});

describe("rapprocher un produit scanné de la liste", () => {
  const produit = { code: "3017624010701", nom: "Lait demi-écrémé", marque: "Lactel" };

  it("même code-barres : sûr", () => {
    const r = articleCorrespondant([article("Lait"), article("Mon lait", { code: "3017624010701" })], produit);
    expect(r).toEqual({ article: expect.objectContaining({ libelle: "Mon lait" }), sur: true });
  });

  it("article écrit à la main : proposé si ses mots sont dans le nom (accents, pluriel ignorés)", () => {
    expect(articleCorrespondant([article("Pâtes"), article("laits")], produit)?.article.libelle).toBe("laits");
    expect(articleCorrespondant([article("lait"), article("lait écrémé")], produit)).toEqual({
      article: expect.objectContaining({ libelle: "lait écrémé" }),
      sur: false,
    });
    expect(articleCorrespondant([article("lactel")], produit)?.sur).toBe(false);
  });

  it("rien si l'article est déjà coché ou sans rapport", () => {
    expect(articleCorrespondant([article("lait", { coche: true }), article("pain")], produit)).toBeNull();
    expect(articleCorrespondant([article("de la")], produit)).toBeNull();
  });
});
