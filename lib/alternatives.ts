/**
 * Choix des « meilleures alternatives » dans la même catégorie.
 *
 * Règle, volontairement simple et explicable :
 *  - un candidat doit avoir un Nutri-Score strictement meilleur, OU un même
 *    Nutri-Score avec un groupe NOVA strictement plus faible ;
 *  - il ne doit être moins bien noté sur aucun des deux indicateurs connus ;
 *  - on écarte ceux qui sont incompatibles avec les critères de l'utilisateur ;
 *  - on classe par Nutri-Score, puis NOVA, puis Green-Score, en gardant
 *    l'ordre de popularité d'Open Food Facts à égalité.
 */
import { candidatAcceptable, type Criteres } from "./preferences";
import type { Candidat, GroupeNova, NoteGreen, NoteNutri, Produit } from "./types";

const RANG_NUTRI: Record<NoteNutri, number> = { a: 1, b: 2, c: 3, d: 4, e: 5 };
const RANG_GREEN: Record<NoteGreen, number> = { "a-plus": 0, a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 };

type Reference = Pick<Produit, "code" | "nutriScore" | "nova">;

/** Faut-il proposer des alternatives pour ce produit ? (Nutri-Score C à E, ou NOVA 4) */
export function meriteAlternatives(p: Pick<Produit, "nutriScore" | "nova">): boolean {
  return (p.nutriScore !== null && RANG_NUTRI[p.nutriScore] >= 3) || p.nova === 4;
}

/** Le candidat est-il objectivement mieux noté que la référence ? */
export function estMeilleur(c: Pick<Candidat, "nutriScore" | "nova">, ref: Pick<Produit, "nutriScore" | "nova">): boolean {
  if (!c.nutriScore) return false; // sans Nutri-Score, on ne peut pas comparer
  const nC = RANG_NUTRI[c.nutriScore];
  const nR = ref.nutriScore ? RANG_NUTRI[ref.nutriScore] : 6;
  const vC: GroupeNova | 5 = c.nova ?? 5;
  const vR: GroupeNova | 5 = ref.nova ?? 5;
  if (nC > nR) return false;
  if (ref.nova !== null && c.nova !== null && vC > vR) return false;
  // À Nutri-Score égal, il faut deux groupes NOVA connus pour dire qu'un produit est meilleur.
  return nC < nR || (nC === nR && ref.nova !== null && c.nova !== null && vC < vR);
}

function cleTri(c: Candidat): number[] {
  return [RANG_NUTRI[c.nutriScore!], c.nova ?? 5, c.greenScore ? RANG_GREEN[c.greenScore] : 7];
}

/** Filtre les candidats meilleurs que la référence (sans critères personnels : utilisable côté serveur). */
export function filtrerMeilleurs(ref: Reference, candidats: Candidat[]): Candidat[] {
  const vus = new Set<string>([ref.code]);
  return candidats.filter((c) => {
    if (vus.has(c.code)) return false;
    vus.add(c.code);
    return estMeilleur(c, ref);
  });
}

/** Choisit les `n` meilleures alternatives, en tenant compte des critères (côté téléphone). */
export function choisirAlternatives(ref: Reference, candidats: Candidat[], criteres: Criteres, n = 3): Candidat[] {
  return filtrerMeilleurs(ref, candidats)
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => candidatAcceptable(c, criteres))
    .sort((a, b) => {
      const ka = cleTri(a.c);
      const kb = cleTri(b.c);
      for (let k = 0; k < ka.length; k++) if (ka[k] !== kb[k]) return ka[k] - kb[k];
      return a.i - b.i; // stabilité : ordre de popularité
    })
    .slice(0, n)
    .map(({ c }) => c);
}

/** Catégories à interroger : la plus précise d'abord, puis sa parente. */
export function categoriesARechercher(categories: string[]): string[] {
  // On ignore les catégories non anglaises « libres » (ex. « de:Other ») souvent mal rangées.
  const propres = categories.filter((c) => c.startsWith("en:"));
  return propres.slice(-2).reverse();
}
