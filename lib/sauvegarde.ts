/**
 * Sauvegarde des données du téléphone dans un fichier, pour changer de téléphone
 * ou se rassurer, sans compte ni serveur : le fichier reste chez la personne.
 * Calculs purs (testés) ; la lecture et l'écriture d'IndexedDB sont dans db.ts.
 */
import type { ArticleListe, EntreeHistorique } from "./db";
import type { EntreePlacard } from "./peremption";
import type { Criteres } from "./preferences";

export const FORMAT_SAUVEGARDE = "courses-plus/sauvegarde";

export interface Sauvegarde {
  format: typeof FORMAT_SAUVEGARDE;
  version: 1;
  creeLe: string; // ISO
  historique: EntreeHistorique[];
  favoris: { code: string; ajouteLe: string }[];
  liste: ArticleListe[];
  placard: EntreePlacard[];
  criteres?: Partial<Criteres>;
  alertes?: { delai: number };
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const chaine = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length < 2000;
const date = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const tableau = <T>(v: unknown, ok: (x: Record<string, unknown>) => boolean): T[] =>
  Array.isArray(v) ? (v.filter((x) => estObjet(x) && ok(x)) as T[]).slice(0, 5000) : [];

/**
 * Vérifie un fichier lu (JSON déjà analysé) et ne garde que les éléments bien formés.
 * Renvoie null si ce n'est pas une sauvegarde de Courses +.
 */
export function lireSauvegarde(brut: unknown): Sauvegarde | null {
  if (!estObjet(brut) || brut.format !== FORMAT_SAUVEGARDE || brut.version !== 1) return null;
  return {
    format: FORMAT_SAUVEGARDE,
    version: 1,
    creeLe: chaine(brut.creeLe) ? brut.creeLe : new Date(0).toISOString(),
    historique: tableau(brut.historique, (e) => chaine(e.code) && chaine(e.vuLe) && estObjet(e.produit) && (e.produit as { code?: unknown }).code === e.code),
    favoris: tableau(brut.favoris, (e) => chaine(e.code) && chaine(e.ajouteLe)),
    liste: tableau(brut.liste, (e) => chaine(e.id) && chaine(e.libelle) && typeof e.coche === "boolean"),
    placard: tableau(brut.placard, (e) => chaine(e.id) && chaine(e.libelle) && date(e.date) && (e.type === "dlc" || e.type === "ddm") && ["actif", "consomme", "jete"].includes(e.etat as string)),
    criteres: estObjet(brut.criteres) ? (brut.criteres as Partial<Criteres>) : undefined,
    alertes: estObjet(brut.alertes) && typeof brut.alertes.delai === "number" ? { delai: Math.min(Math.max(Math.round(brut.alertes.delai), 0), 7) } : undefined,
  };
}

/** Historique fusionné : pour un même produit, la consultation la plus récente l'emporte. */
export function fusionnerHistorique(actuel: EntreeHistorique[], sauvegarde: EntreeHistorique[]): EntreeHistorique[] {
  const parCode = new Map(actuel.map((e) => [e.code, e]));
  for (const e of sauvegarde) {
    const deja = parCode.get(e.code);
    if (!deja || deja.vuLe < e.vuLe) parCode.set(e.code, e);
  }
  return [...parCode.values()];
}

/**
 * Éléments de la sauvegarde absents du téléphone (même identifiant), pour ne
 * rien écraser de ce qui a été modifié depuis.
 */
export function nouveaux<T>(actuel: T[], sauvegarde: T[], cle: (x: T) => string): T[] {
  const connus = new Set(actuel.map(cle));
  return sauvegarde.filter((x) => !connus.has(cle(x)));
}

/** Nom du fichier : courses-plus-2026-12-09.json */
export const nomFichierSauvegarde = (jour: string) => `courses-plus-${jour}.json`;
