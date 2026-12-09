import { describe, expect, it } from "vitest";
import { FORMAT_SAUVEGARDE, fusionnerHistorique, lireSauvegarde, nouveaux } from "@/lib/sauvegarde";
import { nutella } from "./fixtures";

describe("sauvegarde dans un fichier", () => {
  it("refuse un fichier qui n'est pas une sauvegarde", () => {
    expect(lireSauvegarde(null)).toBeNull();
    expect(lireSauvegarde({ format: "autre", version: 1 })).toBeNull();
    expect(lireSauvegarde([1, 2])).toBeNull();
  });

  it("ne garde que les éléments bien formés", () => {
    const s = lireSauvegarde({
      format: FORMAT_SAUVEGARDE,
      version: 1,
      creeLe: "2026-12-09T10:00:00Z",
      historique: [{ code: "1", vuLe: "2026-12-01", produit: { code: "1" } }, { code: "2", vuLe: "x", produit: { code: "3" } }],
      favoris: [{ code: "1", ajouteLe: "2026-12-01" }, { code: 5 }],
      liste: [{ id: "a", libelle: "Pain", coche: false, ajouteLe: "x" }, { id: "b" }],
      placard: [
        { id: "p", libelle: "Yaourt", date: "2026-12-10", type: "dlc", etat: "actif" },
        { id: "q", libelle: "Yaourt", date: "10/12/2026", type: "dlc", etat: "actif" },
      ],
      alertes: { delai: 40 },
    });
    expect(s?.historique.map((e) => e.code)).toEqual(["1"]);
    expect(s?.favoris).toHaveLength(1);
    expect(s?.liste.map((a) => a.libelle)).toEqual(["Pain"]);
    expect(s?.placard.map((e) => e.id)).toEqual(["p"]);
    expect(s?.alertes).toEqual({ delai: 7 });
  });

  it("fusion : la consultation la plus récente l'emporte, rien n'est écrasé", () => {
    const p = nutella();
    const ancien = { code: p.code, produit: p, vuLe: "2026-12-01T10:00:00Z" };
    const recent = { ...ancien, vuLe: "2026-12-08T10:00:00Z" };
    expect(fusionnerHistorique([recent], [ancien])).toEqual([recent]);
    expect(fusionnerHistorique([ancien], [recent])).toEqual([recent]);
    expect(nouveaux([{ id: "a" }], [{ id: "a" }, { id: "b" }], (x) => x.id)).toEqual([{ id: "b" }]);
  });
});
