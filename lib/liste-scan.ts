/**
 * En magasin : relier un produit scanné à un article de la liste de courses.
 * - même code-barres (article ajouté depuis une fiche) : on peut le cocher sans demander ;
 * - article écrit à la main (« lait », « pâtes ») dont les mots se retrouvent dans
 *   le nom du produit : on propose de le cocher.
 */
import type { ArticleListe } from "./db";

const normaliser = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9؀-ۿ]+/g, " ")
    .trim();

// Mots trop courts ou vides de sens pour un rapprochement.
const VIDES = new Set(["de", "du", "des", "la", "le", "les", "un", "une", "et", "au", "aux", "en", "a", "d", "l", "the", "of"]);
const singulier = (m: string) => (m.length > 3 ? m.replace(/(s|x)$/, "") : m);
const mots = (s: string) => normaliser(s).split(" ").filter((m) => m && !VIDES.has(m)).map(singulier);

export interface Correspondance {
  article: ArticleListe;
  /** Vrai si le code-barres est le même : on peut cocher sans demander. */
  sur: boolean;
}

export function articleCorrespondant(
  articles: ArticleListe[],
  produit: { code: string; nom: string | null; marque?: string | null; noms?: (string | undefined)[] },
): Correspondance | null {
  const aCocher = articles.filter((a) => !a.coche);
  const memeCode = aCocher.find((a) => a.code === produit.code);
  if (memeCode) return { article: memeCode, sur: true };
  const nomsProduit = [produit.nom, produit.marque, ...(produit.noms ?? [])].filter((x): x is string => Boolean(x));
  const motsProduit = new Set(nomsProduit.flatMap(mots));
  if (motsProduit.size === 0) return null;
  // Le plus précis d'abord : l'article dont le plus de mots se retrouvent dans le produit.
  const candidats = aCocher
    .filter((a) => !a.code)
    .map((a) => ({ a, m: mots(a.libelle) }))
    .filter(({ m }) => m.length > 0 && m.every((x) => motsProduit.has(x)))
    .sort((x, y) => y.m.length - x.m.length);
  return candidats.length ? { article: candidats[0].a, sur: false } : null;
}
