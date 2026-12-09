import { describe, expect, it } from "vitest";
import { Limiteur, obtenirCreneau, TropDAppels } from "@/lib/limiteur";

describe("Limiteur", () => {
  it("laisse passer jusqu'au maximum puis demande d'attendre la fin de la fenêtre", () => {
    let t = 0;
    const l = new Limiteur(2, 60_000, () => t);
    expect(l.delaiAvantAppel()).toBe(0);
    l.noter();
    t = 10_000;
    l.noter();
    expect(l.delaiAvantAppel()).toBe(50_000);
    t = 60_000;
    expect(l.delaiAvantAppel()).toBe(0);
  });

  it("se met en pause après un refus d'Open Food Facts", () => {
    let t = 0;
    const l = new Limiteur(10, 60_000, () => t);
    l.suspendre(30_000);
    expect(l.delaiAvantAppel()).toBe(30_000);
    t = 30_000;
    expect(l.delaiAvantAppel()).toBe(0);
  });

  it("refuse au lieu d'attendre trop longtemps", async () => {
    const l = new Limiteur(1, 60_000, () => 0);
    await obtenirCreneau(l, 1000);
    await expect(obtenirCreneau(l, 1000)).rejects.toBeInstanceOf(TropDAppels);
  });
});
