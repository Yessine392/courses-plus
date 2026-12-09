/**
 * Stockage local (IndexedDB) : historique, favoris et liste de courses.
 * Ces données ne quittent jamais le téléphone et restent lisibles hors ligne.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { ProduitBilan } from "./bilan";
import type { EntreePlacard, TypeDate } from "./peremption";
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
  placard: { key: string; value: EntreePlacard; indexes: { date: string } };
  reglages: { key: string; value: unknown };
}

let promesse: Promise<IDBPDatabase<Schema>> | null = null;

function base() {
  if (!promesse) {
    promesse = openDB<Schema>("coursesplus", 2, {
      upgrade(db, ancienne) {
        if (ancienne < 1) {
          db.createObjectStore("historique", { keyPath: "code" }).createIndex("vuLe", "vuLe");
          db.createObjectStore("favoris", { keyPath: "code" });
          db.createObjectStore("liste", { keyPath: "id" }).createIndex("ajouteLe", "ajouteLe");
        }
        if (ancienne < 2) {
          // v2 : dates de péremption (« placard ») et réglages lus aussi par le service worker.
          db.createObjectStore("placard", { keyPath: "id" }).createIndex("date", "date");
          db.createObjectStore("reglages");
        }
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

/* Placard : dates de péremption ------------------------------------- */

export async function lirePlacard(): Promise<EntreePlacard[]> {
  const db = await base();
  return db.getAllFromIndex("placard", "date");
}

export async function ajouterAuPlacard(e: {
  libelle: string;
  code?: string;
  image?: string | null;
  categories?: string[];
  date: string;
  type: TypeDate;
}): Promise<EntreePlacard> {
  const db = await base();
  const nouvelle: EntreePlacard = { ...e, id: crypto.randomUUID(), etat: "actif", ajouteLe: new Date().toISOString() };
  await db.put("placard", nouvelle);
  signaler();
  return nouvelle;
}

export async function majPlacard(e: EntreePlacard) {
  const db = await base();
  await db.put("placard", e);
  signaler();
}

/** Consommé ou jeté : l'entrée est gardée 60 jours pour le bilan anti-gaspi. */
export async function terminerPlacard(e: EntreePlacard, etat: "consomme" | "jete") {
  await majPlacard({ ...e, etat, termineLe: new Date().toISOString() });
  const db = await base();
  const limite = new Date(Date.now() - 60 * 86_400_000).toISOString();
  for (const ancienne of await db.getAll("placard")) {
    if (ancienne.termineLe && ancienne.termineLe < limite) await db.delete("placard", ancienne.id);
  }
}

export async function retirerPlacard(id: string) {
  const db = await base();
  await db.delete("placard", id);
  signaler();
}

/* Réglages partagés avec le service worker ---------------------------- */

export interface ReglagesAlertes {
  /** Alerter combien de jours avant la date (0 = le jour même). */
  delai: number;
  /** Dernier jour (AAAA-MM-JJ) où une notification a été montrée, pour n'en montrer qu'une par jour. */
  derniereAlerte?: string;
}

export const REGLAGES_ALERTES_DEFAUT: ReglagesAlertes = { delai: 2 };

export async function lireReglagesAlertes(): Promise<ReglagesAlertes> {
  const db = await base();
  return { ...REGLAGES_ALERTES_DEFAUT, ...((await db.get("reglages", "alertes")) as Partial<ReglagesAlertes> | undefined) };
}

export async function enregistrerReglagesAlertes(r: ReglagesAlertes) {
  const db = await base();
  await db.put("reglages", r, "alertes");
  signaler();
}

/** Langue de l'interface, lue par le service worker pour écrire ses notifications. */
export async function enregistrerLangue(langue: string) {
  const db = await base();
  if ((await db.get("reglages", "langue")) !== langue) await db.put("reglages", langue, "langue");
}

/* Sauvegarde dans un fichier ----------------------------------------- */

/** Toutes les données du téléphone, pour un fichier de sauvegarde. */
export async function exporterDonnees(criteres: unknown): Promise<import("./sauvegarde").Sauvegarde> {
  const { FORMAT_SAUVEGARDE } = await import("./sauvegarde");
  const db = await base();
  const [historique, favoris, liste, placard, alertes] = await Promise.all([
    db.getAll("historique"),
    db.getAll("favoris"),
    db.getAll("liste"),
    db.getAll("placard"),
    lireReglagesAlertes(),
  ]);
  return {
    format: FORMAT_SAUVEGARDE,
    version: 1,
    creeLe: new Date().toISOString(),
    historique,
    favoris,
    liste,
    placard,
    criteres: criteres as import("./sauvegarde").Sauvegarde["criteres"],
    alertes: { delai: alertes.delai },
  };
}

/**
 * Ajoute au téléphone le contenu d'une sauvegarde, sans rien effacer : historique
 * fusionné, favoris, articles et dates absents ajoutés. Renvoie ce qui a été ajouté.
 */
export async function restaurerDonnees(s: import("./sauvegarde").Sauvegarde) {
  const { fusionnerHistorique, nouveaux } = await import("./sauvegarde");
  const db = await base();
  const [historique, favoris, liste, placard] = await Promise.all([db.getAll("historique"), db.getAll("favoris"), db.getAll("liste"), db.getAll("placard")]);
  const histo = fusionnerHistorique(historique, s.historique).sort((a, b) => b.vuLe.localeCompare(a.vuLe)).slice(0, LIMITE_HISTORIQUE);
  const ajouts = {
    produits: nouveaux(historique, s.historique, (e) => e.code).length,
    favoris: nouveaux(favoris, s.favoris, (e) => e.code),
    articles: nouveaux(liste, s.liste, (e) => e.id),
    dates: nouveaux(placard, s.placard, (e) => e.id),
  };
  const tx = db.transaction(["historique", "favoris", "liste", "placard"], "readwrite");
  await tx.objectStore("historique").clear();
  await Promise.all([
    ...histo.map((e) => tx.objectStore("historique").put(e)),
    ...ajouts.favoris.map((e) => tx.objectStore("favoris").put(e)),
    ...ajouts.articles.map((e) => tx.objectStore("liste").put(e)),
    ...ajouts.dates.map((e) => tx.objectStore("placard").put(e)),
  ]);
  await tx.done;
  if (s.alertes) await enregistrerReglagesAlertes({ ...(await lireReglagesAlertes()), delai: s.alertes.delai });
  signaler();
  return { produits: ajouts.produits, favoris: ajouts.favoris.length, articles: ajouts.articles.length, dates: ajouts.dates.length };
}

/** Article de la liste correspondant à un produit scanné ; coché tout de suite si le code-barres est le même. */
export async function rapprocherDeLaListe(produit: Produit) {
  const { articleCorrespondant } = await import("./liste-scan");
  const c = articleCorrespondant(await lireListe(), {
    code: produit.code,
    nom: produit.nom,
    marque: produit.marque,
    noms: [produit.traductions?.en?.nom, produit.traductions?.ar?.nom],
  });
  if (c?.sur) await majArticle({ ...c.article, coche: true });
  return c;
}
