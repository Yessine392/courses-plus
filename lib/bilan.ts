/**
 * Bilan de la liste de courses : répartition Nutri-Score et NOVA des produits
 * scannés, calculée sur le téléphone. Ton factuel : on décrit, on ne note pas
 * la personne.
 */
import type { GroupeNova, NoteNutri, Produit } from "./types";

export type ProduitBilan = Pick<Produit, "code" | "nom" | "nutriScore" | "nova" | "famille">;

export interface Bilan {
  /** Produits alimentaires pris en compte. */
  total: number;
  nutri: Record<NoteNutri | "inconnu", number>;
  nova: Record<GroupeNova | "inconnu", number>;
  /** Nutri-Score moyen (arrondi), parmi les produits notés. */
  moyenneNutri: NoteNutri | null;
  /** Produits qui gagneraient à être remplacés : Nutri-Score D ou E, ou NOVA 4. */
  aRemplacer: ProduitBilan[];
}

const NOTES: NoteNutri[] = ["a", "b", "c", "d", "e"];

export function bilanListe(produits: ProduitBilan[]): Bilan {
  const aliments = produits.filter((p) => p.famille !== "beaute");
  const nutri: Bilan["nutri"] = { a: 0, b: 0, c: 0, d: 0, e: 0, inconnu: 0 };
  const nova: Bilan["nova"] = { 1: 0, 2: 0, 3: 0, 4: 0, inconnu: 0 };
  let somme = 0;
  let notes = 0;
  for (const p of aliments) {
    nutri[p.nutriScore ?? "inconnu"]++;
    nova[p.nova ?? "inconnu"]++;
    if (p.nutriScore) {
      somme += NOTES.indexOf(p.nutriScore);
      notes++;
    }
  }
  return {
    total: aliments.length,
    nutri,
    nova,
    moyenneNutri: notes ? NOTES[Math.round(somme / notes)] : null,
    aRemplacer: aliments.filter((p) => p.nutriScore === "d" || p.nutriScore === "e" || p.nova === 4),
  };
}
