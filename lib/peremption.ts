/**
 * Dates de péremption : calculs purs (testés), sans accès au stockage.
 *
 * Deux sortes de dates, comme sur les emballages :
 *  - DLC « à consommer jusqu'au » : passé ce jour, on ne consomme plus
 *    (produits frais : viande, poisson, laitages frais…) ;
 *  - DDM « à consommer de préférence avant » : passé ce jour, le produit
 *    reste en général consommable, il peut perdre en goût ou en texture.
 */
import { pluriel, tFr, type Traducteur } from "./i18n";

export type TypeDate = "dlc" | "ddm";
export type EtatPlacard = "actif" | "consomme" | "jete";

export interface EntreePlacard {
  id: string;
  libelle: string;
  code?: string; // si l'article vient d'un scan
  image?: string | null;
  categories?: string[]; // catégories Open Food Facts, pour les idées de recettes
  date: string; // AAAA-MM-JJ
  type: TypeDate;
  etat: EtatPlacard;
  ajouteLe: string; // ISO
  termineLe?: string; // ISO, quand consommé ou jeté
}

export type Urgence = "depasse" | "aujourdhui" | "bientot" | "semaine" | "plus-tard";

/** Date du jour au format AAAA-MM-JJ, à l'heure locale du téléphone. */
export function jourLocal(d = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

/** Ajoute des jours à une date AAAA-MM-JJ. */
export function ajouterJours(jour: string, n: number): string {
  const [a, m, j] = jour.split("-").map(Number);
  return jourLocal(new Date(a, m - 1, j + n));
}

/** Nombre de jours entre aujourd'hui et la date (négatif si dépassée). */
export function joursRestants(date: string, aujourdhui: string): number {
  const vers = (s: string) => {
    const [a, m, j] = s.split("-").map(Number);
    return Date.UTC(a, m - 1, j);
  };
  return Math.round((vers(date) - vers(aujourdhui)) / 86_400_000);
}

export function urgence(e: Pick<EntreePlacard, "date">, aujourdhui: string, delaiAlerte = 2): Urgence {
  const n = joursRestants(e.date, aujourdhui);
  if (n < 0) return "depasse";
  if (n === 0) return "aujourdhui";
  if (n <= delaiAlerte) return "bientot";
  if (n <= 7) return "semaine";
  return "plus-tard";
}

/** Libellé court et humain : « aujourd'hui », « demain », « dans 4 jours », « dépassée depuis 2 jours ». */
export function libelleEcheance(e: Pick<EntreePlacard, "date">, aujourdhui: string, t: Traducteur = tFr): string {
  const n = joursRestants(e.date, aujourdhui);
  if (n === 0) return t("aujourd'hui");
  if (n === 1) return t("demain");
  if (n > 1) return t("dans {n} jours", { n });
  if (n === -1) return t("dépassée depuis hier");
  return t("dépassée depuis {n} jours", { n: -n });
}

/** Conseil selon le type de date, une fois la date atteinte ou passée. */
export function conseilDate(e: Pick<EntreePlacard, "date" | "type">, aujourdhui: string, t: Traducteur = tFr): string | null {
  const n = joursRestants(e.date, aujourdhui);
  if (n > 0) return null;
  if (e.type === "dlc") {
    return n === 0 ? t("À consommer aujourd'hui au plus tard.") : t("Date limite dépassée : ne le consommez pas.");
  }
  return n === 0
    ? t("Date de préférence atteinte : le produit reste en général bon.")
    : t("Date de préférence passée : souvent encore bon. Vérifiez l'aspect, l'odeur et l'emballage.");
}

/** Produits actifs qui méritent une alerte (dépassés, aujourd'hui ou dans le délai choisi), les plus urgents d'abord. */
export function aSignaler(entrees: EntreePlacard[], aujourdhui: string, delaiAlerte = 2): EntreePlacard[] {
  return trierParDate(entrees.filter((e) => e.etat === "actif" && joursRestants(e.date, aujourdhui) <= delaiAlerte));
}

export function trierParDate(entrees: EntreePlacard[]): EntreePlacard[] {
  return [...entrees].sort((a, b) => a.date.localeCompare(b.date) || a.libelle.localeCompare(b.libelle, "fr"));
}

/** Texte de la notification. */
export function texteAlerte(urgents: EntreePlacard[], aujourdhui: string, t: Traducteur = tFr): { titre: string; corps: string } | null {
  if (urgents.length === 0) return null;
  const titre =
    urgents.length === 1
      ? `${urgents[0].libelle} : ${libelleEcheance(urgents[0], aujourdhui, t)}`
      : pluriel(t, urgents.length, "{n} produit à finir bientôt", "{n} produits à finir bientôt");
  const corps =
    urgents.length === 1
      ? t("Ouvrez Courses + pour des idées pour le finir.")
      : urgents
          .slice(0, 4)
          .map((e) => `${e.libelle} (${libelleEcheance(e, aujourdhui, t)})`)
          .join(", ") + (urgents.length > 4 ? "…" : "");
  return { titre, corps };
}

/** Bilan anti-gaspi : produits finis et jetés depuis une date (ISO). */
export function bilanAntiGaspi(entrees: EntreePlacard[], depuis: string): { finis: number; jetes: number } {
  const recents = entrees.filter((e) => e.termineLe && e.termineLe >= depuis);
  return { finis: recents.filter((e) => e.etat === "consomme").length, jetes: recents.filter((e) => e.etat === "jete").length };
}

/* Rappels dans l'agenda (fichier .ics) ------------------------------- */

const echapperIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Replie les lignes à 75 octets comme le demande la norme iCalendar (RFC 5545). */
function plier(ligne: string): string {
  const octets = new TextEncoder().encode(ligne);
  if (octets.length <= 75) return ligne;
  const morceaux: string[] = [];
  let courant = "";
  let taille = 0;
  for (const c of ligne) {
    const t = new TextEncoder().encode(c).length;
    if (taille + t > (morceaux.length ? 74 : 75)) {
      morceaux.push(courant);
      courant = "";
      taille = 0;
    }
    courant += c;
    taille += t;
  }
  morceaux.push(courant);
  return morceaux.join("\r\n ");
}

/**
 * Fichier .ics : un rappel par produit, la veille de la date à 18 h
 * (heure locale du téléphone), avec une alarme. Fonctionne avec l'agenda
 * de l'iPhone, d'Android et des ordinateurs, sans compte ni serveur.
 */
export function fichierIcs(entrees: EntreePlacard[], t: Traducteur = tFr, maintenant = new Date()): string {
  const horodatage = maintenant.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Code Commun//Courses +//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of entrees) {
    const veille = ajouterJours(e.date, -1).replace(/-/g, "");
    const date = new Intl.DateTimeFormat(t.locale, { dateStyle: "short" }).format(new Date(`${e.date}T12:00:00`));
    const description =
      e.type === "dlc"
        ? t("{nom}, à consommer jusqu'au {date}. Idées pour le finir dans Courses +.", { nom: e.libelle, date })
        : t("{nom}, à consommer de préférence avant le {date}. Idées pour le finir dans Courses +.", { nom: e.libelle, date });
    const resume = t("Finir : {nom}", { nom: e.libelle });
    lignes.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@courses-plus`,
      `DTSTAMP:${horodatage}`,
      `DTSTART:${veille}T180000`,
      "DURATION:PT15M",
      `SUMMARY:${echapperIcs(resume)}`,
      `DESCRIPTION:${echapperIcs(description)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${echapperIcs(resume)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lignes.push("END:VCALENDAR");
  return lignes.map(plier).join("\r\n") + "\r\n";
}

/* Type de date le plus probable ----------------------------------------- */

const SECS = ["en:pastas", "en:rices", "en:canned-foods", "en:biscuits", "en:breakfast-cereals", "en:chocolates", "en:spreads", "en:beverages", "en:sugars", "en:flours", "en:legumes", "en:coffees", "en:teas", "en:snacks", "en:condiments", "en:sauces", "en:oils"];
const FRAIS = ["en:fresh-foods", "en:meats", "en:fishes", "en:seafood", "en:yogurts", "en:fresh-creams", "en:milks", "en:hams", "en:prepared-meats", "en:fresh-pastas", "en:desserts", "en:dairy-desserts", "en:prepared-salads", "en:meals"];

/**
 * Proposition par défaut : DLC pour les produits frais, DDM pour l'épicerie.
 * En cas de doute, DLC (le choix le plus prudent). La personne peut changer.
 */
export function typeProbable(categories: string[] | undefined): TypeDate {
  const c = new Set(categories ?? []);
  if (FRAIS.some((x) => c.has(x))) return "dlc";
  if (SECS.some((x) => c.has(x))) return "ddm";
  return "dlc";
}
