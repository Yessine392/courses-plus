/**
 * Stockage local (IndexedDB) : historique, favoris et liste de courses.
 * Ces données ne quittent jamais le téléphone et restent lisibles hors ligne.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { ProduitBilan } from "./bilan";
import type { Produit } from "./types";

export interface EntreeHistorique {
  code: string;
  produit: Produit;
  vuLe: string; // ISO
}

export interface ArticleListe {
  id: string;
  libelle: string;
  code?: string; // si l'article vient d'un scan
  image?: string | null;
  nutriScore?: Produit["nutriScore"];
  coche: boolean;
  ajouteLe: string;
}

interface Schema extends DBSchema {
  historique: { key: string; value: EntreeHistorique; indexes: { vuLe: string } };
  favoris: { key: string; value: { code: string; ajouteLe: string } };
  liste: { key: string; value: ArticleListe; indexes: { ajouteLe: string } };
}

let promesse: Promise<IDBPDatabase<Schema>> | null = null;

function base() {
  if (!promesse) {
    promesse = openDB<Schema>("coursesplus", 1, {
      upgrade(db) {
        db.createObjectStore("historique", { keyPath: "code" }).createIndex("vuLe", "vuLe");
        db.createObjectStore("favoris", { keyPath: "code" });
        db.createObjectStore("liste", { keyPath: "id" }).createIndex("ajouteLe", "ajouteLe");
      },
    });
  }
  return promesse;
}

/** Prévient les écrans ouverts qu'une donnée locale a changé. */
function signaler() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("coursesplus:donnees"));
}

/* Historique ------------------------------------------------------- */

const LIMITE_HISTORIQUE = 300;

export async function ajouterHistorique(produit: Produit) {
  const db = await base();
  await db.put("historique", { code: produit.code, produit, vuLe: new Date().toISOString() });
  // On garde les 300 derniers produits pour ne pas encombrer le téléphone.
  const tous = await db.getAllKeysFromIndex("historique", "vuLe");
  if (tous.length > LIMITE_HISTORIQUE) {
    const tx = db.transaction("historique", "readwrite");
    await Promise.all(tous.slice(0, tous.length - LIMITE_HISTORIQUE).map((k) => tx.store.delete(k)));
    await tx.done;
  }
  signaler();
}

export async function lireHistorique(): Promise<EntreeHistorique[]> {
  const db = await base();
  return (await db.getAllFromIndex("historique", "vuLe")).reverse();
}

export async function produitLocal(code: string): Promise<Produit | undefined> {
  const db = await base();
  return (await db.get("historique", code))?.produit;
}

export async function effacerHistorique() {
  const db = await base();
  await db.clear("historique");
  signaler();
}

export async function retirerHistorique(code: string) {
  const db = await base();
  await db.delete("historique", code);
  signaler();
}

/* Favoris ---------------------------------------------------------- */

export async function estFavori(code: string) {
  const db = await base();
  return Boolean(await db.get("favoris", code));
}

export async function basculerFavori(code: string): Promise<boolean> {
  const db = await base();
  const existe = await db.get("favoris", code);
  if (existe) await db.delete("favoris", code);
  else await db.put("favoris", { code, ajouteLe: new Date().toISOString() });
  signaler();
  return !existe;
}

export async function lireFavoris(): Promise<Set<string>> {
  const db = await base();
  return new Set(await db.getAllKeys("favoris"));
}

/* Liste de courses ------------------------------------------------- */

export async function lireListe(): Promise<ArticleListe[]> {
  const db = await base();
  return db.getAllFromIndex("liste", "ajouteLe");
}

export async function ajouterArticle(article: Omit<ArticleListe, "id" | "coche" | "ajouteLe">) {
  const db = await base();
  // Un produit scanné n'est ajouté qu'une fois.
  if (article.code) {
    const deja = (await db.getAll("liste")).find((a) => a.code === article.code && !a.coche);
    if (deja) return deja;
  }
  const nouvel: ArticleListe = {
    ...article,
    id: crypto.randomUUID(),
    coche: false,
    ajouteLe: new Date().toISOString(),
  };
  await db.put("liste", nouvel);
  signaler();
  return nouvel;
}

export async function majArticle(article: ArticleListe) {
  const db = await base();
  await db.put("liste", article);
  signaler();
}

export async function retirerArticle(id: string) {
  const db = await base();
  await db.delete("liste", id);
  signaler();
}

export async function retirerCoches() {
  const db = await base();
  const tx = db.transaction("liste", "readwrite");
  for (const a of await tx.store.getAll()) if (a.coche) await tx.store.delete(a.id);
  await tx.done;
  signaler();
}

/* Sélection pour la comparaison (2 ou 3 produits) ------------------ */

const CLE_COMPARAISON = "coursesplus:comparaison";

export function lireComparaison(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLE_COMPARAISON) ?? "[]");
  } catch {
    return [];
  }
}

export function basculerComparaison(code: string): string[] {
  const actuels = lireComparaison();
  const suivants = actuels.includes(code)
    ? actuels.filter((c) => c !== code)
    : [...actuels, code].slice(-3); // 3 au maximum : le plus ancien sort
  localStorage.setItem(CLE_COMPARAISON, JSON.stringify(suivants));
  signaler();
  return suivants;
}

export function viderComparaison() {
  localStorage.setItem(CLE_COMPARAISON, "[]");
  signaler();
}

/**
 * Produits scannés de la liste (non cochés), avec leurs notes tirées de
 * l'historique du téléphone. Sert au bilan de la liste.
 */
export async function lireProduitsDeLaListe(): Promise<ProduitBilan[]> {
  const db = await base();
  const articles = (await db.getAllFromIndex("liste", "ajouteLe")).filter((a) => a.code && !a.coche);
  return Promise.all(
    articles.map(async (a) => {
      const p = (await db.get("historique", a.code!))?.produit;
      return {
        code: a.code!,
        nom: p?.nom ?? a.libelle,
        nutriScore: p?.nutriScore ?? a.nutriScore ?? null,
        nova: p?.nova ?? null,
        famille: p?.famille,
      };
    }),
  );
}
