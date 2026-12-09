import { describe, expect, it } from "vitest";
import { decoderListe, encoderListe } from "@/lib/partage";

describe("partage de la liste", () => {
  it("encode puis décode la liste à l'identique", async () => {
    const liste = [{ libelle: "Pain complet" }, { libelle: "Nutella", code: "3017624010701" }, { libelle: "Œufs × 6 — bio" }];
    const code = await encoderListe(liste);
    expect(code).toMatch(/^[zj][A-Za-z0-9_-]+$/);
    expect(await decoderListe(code)).toEqual(liste);
  });

  it("refuse un lien abîmé et nettoie les données inattendues", async () => {
    expect(await decoderListe("zpasunlien")).toBeNull();
    expect(await decoderListe("xabc")).toBeNull();
    const brut = "j" + Buffer.from(JSON.stringify({ v: 1, a: [["Lait", "abc"], [42], ["  "], ["Riz"]] })).toString("base64url");
    expect(await decoderListe(brut)).toEqual([{ libelle: "Lait" }, { libelle: "Riz" }]);
  });
});
