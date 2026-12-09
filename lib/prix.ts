/** Résumé des prix relevés (calculé sur le téléphone). */
import type { PrixReleve } from "./types";

/** Médiane des prix (hors promotions s'il y en a assez), ou `null`. */
export function prixMedian(releves: PrixReleve[]): number | null {
  const normaux = releves.filter((r) => !r.promo);
  const base = (normaux.length >= 3 ? normaux : releves).map((r) => r.prix).sort((a, b) => a - b);
  if (base.length === 0) return null;
  const m = Math.floor(base.length / 2);
  return base.length % 2 ? base[m] : Math.round(((base[m - 1] + base[m]) / 2) * 100) / 100;
}

export const formaterPrix = (n: number, devise = "EUR", locale = "fr-FR") =>
  new Intl.NumberFormat(locale, { style: "currency", currency: devise }).format(n);
