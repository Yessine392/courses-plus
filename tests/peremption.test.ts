import { describe, expect, it } from "vitest";
import {
  aSignaler,
  ajouterJours,
  bilanAntiGaspi,
  conseilDate,
  fichierIcs,
  joursRestants,
  libelleEcheance,
  texteAlerte,
  urgence,
  type EntreePlacard,
} from "@/lib/peremption";

const entree = (libelle: string, date: string, autres: Partial<EntreePlacard> = {}): EntreePlacard => ({
  id: libelle,
  libelle,
  date,
  type: "dlc",
  etat: "actif",
  ajouteLe: "2026-12-01T10:00:00.000Z",
  ...autres,
});

const AUJ = "2026-12-08";

describe("dates", () => {
  it("compte les jours, y compris d'un mois à l'autre", () => {
    expect(joursRestants("2026-12-10", AUJ)).toBe(2);
    expect(joursRestants("2026-12-05", AUJ)).toBe(-3);
    expect(ajouterJours("2026-12-30", 3)).toBe("2027-01-02");
    expect(ajouterJours("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("classe par urgence et formule l'échéance", () => {
    expect(urgence(entree("a", "2026-12-07"), AUJ)).toBe("depasse");
    expect(urgence(entree("a", AUJ), AUJ)).toBe("aujourdhui");
    expect(urgence(entree("a", "2026-12-10"), AUJ)).toBe("bientot");
    expect(urgence(entree("a", "2026-12-14"), AUJ)).toBe("semaine");
    expect(urgence(entree("a", "2026-12-30"), AUJ)).toBe("plus-tard");
    expect(libelleEcheance(entree("a", "2026-12-09"), AUJ)).toBe("demain");
    expect(libelleEcheance(entree("a", "2026-12-06"), AUJ)).toBe("dépassée depuis 2 jours");
  });

  it("distingue DLC et DDM une fois la date passée", () => {
    expect(conseilDate(entree("a", "2026-12-07"), AUJ)).toContain("ne le consommez pas");
    expect(conseilDate(entree("a", "2026-12-07", { type: "ddm" }), AUJ)).toContain("souvent encore bon");
    expect(conseilDate(entree("a", "2026-12-20"), AUJ)).toBeNull();
  });
});

describe("alertes", () => {
  const placard = [
    entree("Yaourts", "2026-12-09"),
    entree("Jambon", "2026-12-08"),
    entree("Riz", "2027-06-01", { type: "ddm" }),
    entree("Lait", "2026-12-07", { etat: "consomme" }),
  ];

  it("ne retient que les produits actifs dans le délai, les plus urgents d'abord", () => {
    expect(aSignaler(placard, AUJ).map((e) => e.libelle)).toEqual(["Jambon", "Yaourts"]);
    expect(aSignaler(placard, AUJ, 0).map((e) => e.libelle)).toEqual(["Jambon"]);
  });

  it("rédige la notification", () => {
    expect(texteAlerte(aSignaler(placard, AUJ), AUJ)).toEqual({
      titre: "2 produits à finir bientôt",
      corps: "Jambon (aujourd'hui), Yaourts (demain)",
    });
    expect(texteAlerte([], AUJ)).toBeNull();
  });

  it("fait le bilan anti-gaspi", () => {
    const fin = [
      entree("a", AUJ, { etat: "consomme", termineLe: "2026-12-05T10:00:00Z" }),
      entree("b", AUJ, { etat: "jete", termineLe: "2026-12-06T10:00:00Z" }),
      entree("c", AUJ, { etat: "consomme", termineLe: "2026-11-01T10:00:00Z" }),
    ];
    expect(bilanAntiGaspi(fin, "2026-12-01")).toEqual({ finis: 1, jetes: 1 });
  });
});

describe("fichier agenda (.ics)", () => {
  it("crée un rappel la veille à 18 h, avec une alarme et un texte échappé", () => {
    const ics = fichierIcs([entree("Crème, fraîche; bio", "2026-12-10")], undefined, new Date("2026-12-08T10:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261209T180000");
    expect(ics).toContain("SUMMARY:Finir : Crème\\, fraîche\; bio");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
});

describe("type de date proposé", () => {
  it("DLC pour le frais, DDM pour l'épicerie, DLC en cas de doute", async () => {
    const { typeProbable } = await import("@/lib/peremption");
    expect(typeProbable(["en:dairies", "en:yogurts"])).toBe("dlc");
    expect(typeProbable(["en:spreads", "en:sweet-spreads"])).toBe("ddm");
    expect(typeProbable(undefined)).toBe("dlc");
  });
});
