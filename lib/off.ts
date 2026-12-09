/**
 * Accès à Open Food Facts (OFF).
 *
 * Documentation vérifiée : https://openfoodfacts.github.io/openfoodfacts-server/api/
 * - Lecture produit : API v3  → /api/v3/product/{code}
 * - Recherche       : Search-a-licious → search.openfoodfacts.org/search
 * - Taxonomies      : API v2  → /api/v2/taxonomy
 * Limites : 15 lectures/min/IP, 10 recherches/min/IP (+ limite globale → 503).
 *
 * Ce module contient :
 *  1. des fonctions pures de normalisation (testées) ;
 *  2. des fonctions d'appel réseau, utilisées uniquement par nos routes serveur.
 */
import type {
  Candidat,
  FicheAdditif,
  GroupeNova,
  Niveau,
  NoteGreen,
  NoteNutri,
  Produit,
  PrixReleve,
  StatutAnalyse,
} from "./types";
import { Limiteur, obtenirCreneau, TropDAppels } from "./limiteur";

/** Adresse de l'API (modifiable pour les tests locaux, ex. un faux serveur). */
export const OFF_BASE = process.env.OFF_BASE_URL ?? "https://world.openfoodfacts.org";
/** Open Beauty Facts (cosmétiques) : même logiciel, même API. */
export const OBF_BASE = process.env.OBF_BASE_URL ?? "https://world.openbeautyfacts.org";

/** Champs demandés pour un cosmétique (pas de Nutri-Score ni de nutrition). */
export const CHAMPS_BEAUTE = [
  "code",
  "product_name",
  "product_name_fr",
  "generic_name_fr",
  "brands",
  "quantity",
  "image_front_url",
  "image_front_small_url",
  "ingredients_text_fr",
  "ingredients_text",
  // Versions traduites par la communauté, affichées si l'appli est en anglais ou en arabe.
  "product_name_en",
  "product_name_ar",
  "ingredients_text_en",
  "ingredients_text_ar",
  "ingredients_analysis_tags",
  "labels_tags",
  "origins",
  "manufacturing_places",
  "categories_tags",
  "categories_hierarchy",
  "last_modified_t",
].join(",");

/** Champs demandés pour une fiche produit (noms vérifiés dans la doc et sur une réponse réelle). */
export const CHAMPS_PRODUIT = [
  "code",
  "product_name",
  "product_name_fr",
  "generic_name_fr",
  "brands",
  "quantity",
  "image_front_url",
  "image_front_small_url",
  "nutriscore_grade",
  "nova_group",
  "environmental_score_grade", // nouveau nom du Green-Score (déc. 2024)
  "ecoscore_grade", // ancien nom, encore renvoyé par l'API
  "ingredients_text_fr",
  "ingredients_text",
  // Versions traduites par la communauté, affichées si l'appli est en anglais ou en arabe.
  "product_name_en",
  "product_name_ar",
  "ingredients_text_en",
  "ingredients_text_ar",
  "ingredients_analysis_tags",
  "additives_tags",
  "allergens_tags",
  "traces_tags",
  "labels_tags",
  "origins",
  "manufacturing_places",
  "categories_tags",
  "categories_hierarchy",
  "nutrient_levels",
  "nutriments",
  "nutrition_data_per",
  "last_modified_t",
].join(",");

/** Champs demandés pour les candidats « alternative » (réponse plus légère). */
export const CHAMPS_CANDIDAT = [
  "code",
  "ingredients_n",
  "allergens",
  "traces",
  "additives",
  "product_name",
  "product_name_fr",
  "brands",
  "image_front_small_url",
  "nutriscore_grade",
  "nova_group",
  "environmental_score_grade",
  "ecoscore_grade",
  "allergens_tags",
  "traces_tags",
  "additives_tags",
  "ingredients_analysis_tags",
].join(",");

/** User-Agent exigé par Open Food Facts. Contact optionnel via OFF_CONTACT. */
export function userAgent(): string {
  const contact = process.env.OFF_CONTACT?.trim();
  return `CoursesPlus/1.0 (Code Commun${contact ? `; ${contact}` : ""})`;
}

/* ------------------------------------------------------------------ */
/* 1. Normalisation (fonctions pures)                                  */
/* ------------------------------------------------------------------ */

// Les réponses OFF sont peu typées : on lit prudemment.
type Brut = Record<string, unknown>;

const texte = (v: unknown): string | null =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : null;

const tableau = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const nombre = (v: unknown): number | undefined => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};

export function lireNutriScore(v: unknown): NoteNutri | null {
  const s = typeof v === "string" ? v.toLowerCase() : "";
  return (["a", "b", "c", "d", "e"] as const).find((x) => x === s) ?? null;
}

export function lireGreenScore(v: unknown): NoteGreen | null {
  const s = typeof v === "string" ? v.toLowerCase() : "";
  return (["a-plus", "a", "b", "c", "d", "e", "f"] as const).find((x) => x === s) ?? null;
}

export function lireNova(v: unknown): GroupeNova | null {
  const n = nombre(v);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : null;
}

/**
 * Traduit `ingredients_analysis_tags` (ex. "en:non-vegan", "en:palm-oil-free",
 * "en:may-contain-palm-oil", "en:vegan-status-unknown").
 */
export function lireAnalyse(tags: string[]): Produit["analyse"] {
  const statut = (oui: string, non: string, peutEtre: string): StatutAnalyse => {
    if (tags.includes(oui)) return "oui";
    if (tags.includes(non)) return "non";
    if (tags.includes(peutEtre)) return "peut-etre";
    return "inconnu";
  };
  return {
    vegan: statut("en:vegan", "en:non-vegan", "en:maybe-vegan"),
    vegetarien: statut("en:vegetarian", "en:non-vegetarian", "en:maybe-vegetarian"),
    // Pour l'huile de palme, « oui » signifie « en contient ».
    huileDePalme: statut("en:palm-oil", "en:palm-oil-free", "en:may-contain-palm-oil"),
  };
}

function lireNiveaux(v: unknown): Produit["niveaux"] {
  const res: Produit["niveaux"] = {};
  if (v && typeof v === "object") {
    for (const cle of ["fat", "saturated-fat", "sugars", "salt"] as const) {
      const n = (v as Brut)[cle];
      if (n === "low" || n === "moderate" || n === "high") res[cle] = n as Niveau;
    }
  }
  return res;
}

/** Transforme une fiche OFF brute en `Produit` compact. */
/** Nom et ingrédients saisis en anglais ou en arabe sur Open Food Facts (s'il y en a). */
export function lireTraductions(brut: Brut): Produit["traductions"] {
  const r: NonNullable<Produit["traductions"]> = {};
  for (const l of ["en", "ar"] as const) {
    const nom = texte(brut[`product_name_${l}`]);
    const ingredients = texte(brut[`ingredients_text_${l}`]);
    if (nom || ingredients) r[l] = { ...(nom && { nom }), ...(ingredients && { ingredients }) };
  }
  return Object.keys(r).length ? r : undefined;
}

export function normaliserProduit(brut: Brut, code: string, maintenant = new Date()): Produit {
  const n = (brut.nutriments ?? {}) as Brut;
  const categories = tableau(brut.categories_hierarchy).length
    ? tableau(brut.categories_hierarchy)
    : tableau(brut.categories_tags);
  const lastMod = nombre(brut.last_modified_t);
  const boisson = categories.includes("en:beverages");
  return {
    code: texte(brut.code) ?? code,
    famille: "aliment",
    nom: texte(brut.product_name_fr) ?? texte(brut.product_name) ?? texte(brut.generic_name_fr),
    marque: texte(brut.brands)?.split(",")[0].trim() ?? null,
    quantite: texte(brut.quantity),
    image: texte(brut.image_front_url),
    imagePetite: texte(brut.image_front_small_url) ?? texte(brut.image_front_url),
    nutriScore: lireNutriScore(brut.nutriscore_grade),
    nova: lireNova(brut.nova_group),
    greenScore: lireGreenScore(brut.environmental_score_grade) ?? lireGreenScore(brut.ecoscore_grade),
    ingredients: texte(brut.ingredients_text_fr) ?? texte(brut.ingredients_text),
    traductions: lireTraductions(brut),
    allergenes: tableau(brut.allergens_tags),
    traces: tableau(brut.traces_tags),
    additifs: tableau(brut.additives_tags),
    labels: tableau(brut.labels_tags),
    origine: texte(brut.origins),
    lieuxFabrication: texte(brut.manufacturing_places),
    categories,
    niveaux: lireNiveaux(brut.nutrient_levels),
    nutriments: {
      energieKcal: nombre(n["energy-kcal_100g"]),
      matieresGrasses: nombre(n["fat_100g"]),
      acidesGrasSatures: nombre(n["saturated-fat_100g"]),
      glucides: nombre(n["carbohydrates_100g"]),
      sucres: nombre(n["sugars_100g"]),
      fibres: nombre(n["fiber_100g"]),
      proteines: nombre(n["proteins_100g"]),
      sel: nombre(n["salt_100g"]),
    },
    pour: brut.nutrition_data_per === "100ml" || boisson ? "100ml" : "100g",
    boisson,
    analyse: lireAnalyse(tableau(brut.ingredients_analysis_tags)),
    majOff: lastMod ? new Date(lastMod * 1000).toISOString() : null,
    luLe: maintenant.toISOString(),
  };
}

/** Marque : « Ferrero, X » (API produit) ou ["xx:Ferrero"] (Search-a-licious). */
export function lireMarque(v: unknown): string | null {
  const brute = Array.isArray(v) ? texte(v[0]) : texte(v)?.split(",")[0];
  return brute ? brute.replace(/^[a-z]{2}:/, "").trim() || null : null;
}

export function normaliserCandidat(brut: Brut): Candidat | null {
  const code = texte(brut.code);
  const nom = texte(brut.product_name_fr) ?? texte(brut.product_name);
  if (!code || !nom) return null;
  return {
    code,
    nom,
    marque: lireMarque(brut.brands),
    imagePetite: texte(brut.image_front_small_url),
    nutriScore: lireNutriScore(brut.nutriscore_grade),
    nova: lireNova(brut.nova_group),
    greenScore: lireGreenScore(brut.environmental_score_grade) ?? lireGreenScore(brut.ecoscore_grade),
    // Search-a-licious nomme ces champs « allergens », « traces »… ; l'API produit « allergens_tags »…
    allergenes: tableau(brut.allergens_tags).length ? tableau(brut.allergens_tags) : tableau(brut.allergens),
    traces: tableau(brut.traces_tags).length ? tableau(brut.traces_tags) : tableau(brut.traces),
    additifs: tableau(brut.additives_tags).length ? tableau(brut.additives_tags) : tableau(brut.additives),
    analyse: lireAnalyse(tableau(brut.ingredients_analysis_tags)),
    // Sans liste d'ingrédients, les allergènes ne peuvent pas être vérifiés.
    ingredientsConnus: (nombre(brut.ingredients_n) ?? 0) > 0 || Boolean(texte(brut.ingredients_text)),
  };
}

/** Fonctions des additifs (taxonomie OFF `additives_classes`) en français. */
// i18n : valeurs traduites à l'affichage
export const FONCTIONS_ADDITIFS: Record<string, string> = {
  "en:acid": "acidifiant",
  "en:acidity-regulator": "correcteur d'acidité",
  "en:anti-caking-agent": "antiagglomérant",
  "en:anti-foaming-agent": "antimoussant",
  "en:antioxidant": "antioxydant",
  "en:bulking-agent": "agent de charge",
  "en:carrier": "support",
  "en:colour": "colorant",
  "en:colour-retention-agent": "stabilisateur de couleur",
  "en:emulsifier": "émulsifiant",
  "en:emulsifying-salts": "sels de fonte",
  "en:firming-agent": "affermissant",
  "en:flavour-enhancer": "exhausteur de goût",
  "en:flour-treatment-agent": "agent de traitement de la farine",
  "en:foaming-agent": "agent moussant",
  "en:gelling-agent": "gélifiant",
  "en:glazing-agent": "agent d'enrobage",
  "en:humectant": "humectant",
  "en:modified-starch": "amidon modifié",
  "en:packaging-gas": "gaz d'emballage",
  "en:preservative": "conservateur",
  "en:propellant": "gaz propulseur",
  "en:raising-agent": "poudre à lever",
  "en:sequestrant": "séquestrant",
  "en:stabiliser": "stabilisant",
  "en:sweetener": "édulcorant",
  "en:thickener": "épaississant",
  "en:coagulant": "coagulant",
};

// i18n : valeurs traduites à l'affichage
const GROUPES_POPULATION: Record<string, string> = {
  "en:infants": "nourrissons",
  "en:toddlers": "jeunes enfants",
  "en:children": "enfants",
  "en:adolescents": "adolescents",
  "en:adults": "adultes",
  "en:elderly": "personnes âgées",
};

/** Lit une propriété de taxonomie, d'abord en français puis en anglais. */
function prop(entree: Brut, cle: string): string | null {
  const v = entree[cle] as Record<string, string> | undefined;
  return v ? (texte(v.fr) ?? texte(v.en)) : null;
}

const liste = (s: string | null): string[] =>
  s ? s.split(",").map((x) => x.trim()).filter(Boolean) : [];

/** Transforme une entrée de la taxonomie des additifs en fiche lisible. */
export function normaliserAdditif(tag: string, entree: Brut | undefined): FicheAdditif {
  const code = tag.replace(/^en:/, "").toUpperCase();
  if (!entree) return { tag, nom: code, fonctions: [], evaluation: null };
  const risqueBrut = prop(entree, "efsa_evaluation_overexposure_risk");
  const risque =
    risqueBrut === "en:high" ? "eleve" : risqueBrut === "en:moderate" ? "modere" : risqueBrut === "en:no" ? "aucun" : null;
  const date = prop(entree, "efsa_evaluation_date");
  let url = prop(entree, "efsa_evaluation_url");
  if (url && !/^https?:\/\//.test(url)) url = `https://${url}`;
  const aEvaluation = risque !== null || date !== null || url !== null;
  return {
    tag,
    nom: prop(entree, "name") ?? code,
    nomsTraduits: {
      en: texte((entree.name as Record<string, string> | undefined)?.en) ?? undefined,
      ar: texte((entree.name as Record<string, string> | undefined)?.ar) ?? undefined,
    },
    fonctions: liste(prop(entree, "additives_classes")).map((c) => FONCTIONS_ADDITIFS[c] ?? c.replace(/^en:/, "")),
    evaluation: aEvaluation
      ? {
          risque,
          date,
          url,
          titre: prop(entree, "efsa_evaluation"),
          groupes95e: liste(prop(entree, "efsa_evaluation_exposure_95th_greater_than_adi"))
            .filter((g) => g !== "en:no-group")
            .map((g) => GROUPES_POPULATION[g] ?? g.replace(/^en:/, "")),
        }
      : null,
  };
}

/* ------------------------------------------------------------------ */
/* 2. Appels réseau (serveur uniquement)                               */
/* ------------------------------------------------------------------ */

export class ErreurOff extends Error {
  constructor(
    message: string,
    public temporaire: boolean,
    /** Secondes conseillées avant un nouvel essai (limite d'appels atteinte). */
    public reessayerDansS?: number,
  ) {
    super(message);
  }
}

/**
 * Espacement minimal entre deux appels sortants d'une même instance,
 * pour ne jamais envoyer de rafale vers Open Food Facts.
 */
const ESPACEMENT_MS = 250;
let prochainCreneau = 0;
async function attendreCreneau() {
  const maintenant = Date.now();
  const attente = Math.max(0, prochainCreneau - maintenant);
  prochainCreneau = Math.max(maintenant, prochainCreneau) + ESPACEMENT_MS;
  if (attente > 0) await new Promise((r) => setTimeout(r, attente));
}

/** Un limiteur par type d'appel, avec une marge sous les limites d'OFF (15 et 10 par minute). */
const LIMITES = {
  produit: new Limiteur(13),
  beaute: new Limiteur(13),
  recherche: new Limiteur(8),
  taxonomie: new Limiteur(20),
  prix: new Limiteur(20),
};
type TypeAppel = keyof typeof LIMITES;

async function appelerOff(url: string, type: TypeAppel, delaiMs = 8000): Promise<Response> {
  const limiteur = LIMITES[type];
  try {
    // On accepte de patienter un peu (quelqu'un attend la réponse), pas indéfiniment.
    await obtenirCreneau(limiteur, type === "recherche" ? 2000 : 3000);
  } catch (e) {
    if (e instanceof TropDAppels) throw new ErreurOff(e.message, true, e.reessayerDansS);
    throw e;
  }
  await attendreCreneau();
  let rep: Response;
  try {
    rep = await fetch(url, {
      headers: { "User-Agent": userAgent(), Accept: "application/json" },
      signal: AbortSignal.timeout(delaiMs),
      // Pas d'option `cache` ici : le cache est géré par « use cache » dans les routes et par le CDN.
    });
  } catch (e) {
    console.error("[off] appel impossible :", (e as Error)?.message);
    throw new ErreurOff("Open Food Facts ne répond pas pour le moment.", true);
  }
  if (rep.status === 429 || rep.status === 503) {
    // OFF demande de ralentir : on arrête d'appeler pendant une minute.
    limiteur.suspendre(60_000);
    throw new ErreurOff("Open Food Facts est très sollicité, réessayez dans un instant.", true, 60);
  }
  return rep;
}

/** Lit un produit. Renvoie `null` si le produit n'existe ni dans Open Food Facts, ni dans Open Beauty Facts. */
export async function lireProduitOff(code: string): Promise<Produit | null> {
  const aliment = await lireDansBase(code, "produit");
  if (aliment) return aliment;
  // Code inconnu en alimentaire : c'est peut-être un cosmétique.
  try {
    return await lireDansBase(code, "beaute");
  } catch {
    return null; // Open Beauty Facts indisponible : on reste sur « inconnu »
  }
}

async function lireDansBase(code: string, base: "produit" | "beaute"): Promise<Produit | null> {
  const url =
    base === "produit"
      ? `${OFF_BASE}/api/v3/product/${encodeURIComponent(code)}?fields=${CHAMPS_PRODUIT}&lc=fr&cc=fr`
      : `${OBF_BASE}/api/v3/product/${encodeURIComponent(code)}?fields=${CHAMPS_BEAUTE}&lc=fr&cc=fr`;
  const rep = await appelerOff(url, base);
  if (rep.status === 404) return null;
  if (rep.status === 429 || rep.status >= 500) {
    throw new ErreurOff("Open Food Facts est très sollicité, réessayez dans un instant.", true);
  }
  const json = (await rep.json().catch(() => null)) as Brut | null;
  if (!json) throw new ErreurOff("Réponse illisible d'Open Food Facts.", true);
  const resultat = (json.result as Brut | undefined)?.id;
  if (json.status === "failure" || resultat === "product_not_found" || !json.product) return null;
  const produit = normaliserProduit(json.product as Brut, code);
  return base === "beaute" ? { ...produit, famille: "beaute" } : produit;
}

/**
 * Adresse de Search-a-licious, le moteur de recherche d'Open Food Facts.
 * Depuis fin 2026, /api/v2/search est réservé aux personnes connectées ;
 * la doc OFF renvoie vers Search-a-licious pour la recherche.
 */
export const OFF_RECHERCHE = process.env.OFF_SEARCH_URL ?? "https://search.openfoodfacts.org";

/**
 * Cherche les produits les plus scannés d'une catégorie vendus en France,
 * en ne gardant que les Nutri-Scores listés dans `notesAdmises`.
 */
export async function chercherCategorieOff(categorie: string, notesAdmises: string[], taille = 100): Promise<Candidat[]> {
  const filtres = [`categories:"${categorie}"`, `countries:"en:france"`];
  if (notesAdmises.length) filtres.push(`nutriscore_grade:(${notesAdmises.join(" OR ")})`);
  const params = new URLSearchParams({
    q: filtres.join(" AND "),
    fields: CHAMPS_CANDIDAT,
    page_size: String(taille),
    sort_by: "-unique_scans_n",
  });
  const rep = await appelerOff(`${OFF_RECHERCHE}/search?${params}`, "recherche", 10000);
  if (!rep.ok) throw new ErreurOff("La recherche Open Food Facts est indisponible.", true);
  const json = (await rep.json().catch(() => null)) as { hits?: Brut[]; products?: Brut[] } | null;
  return (json?.hits ?? json?.products ?? []).map(normaliserCandidat).filter((c): c is Candidat => c !== null);
}

/** Récupère les fiches de plusieurs additifs depuis la taxonomie OFF. */
export async function lireAdditifsOff(tags: string[]): Promise<FicheAdditif[]> {
  const params = new URLSearchParams({
    tagtype: "additives",
    tags: tags.join(","),
    fields:
      "name,additives_classes,efsa_evaluation,efsa_evaluation_date,efsa_evaluation_url,efsa_evaluation_overexposure_risk,efsa_evaluation_exposure_95th_greater_than_adi",
    lc: "fr,en,ar",
  });
  const rep = await appelerOff(`${OFF_BASE}/api/v2/taxonomy?${params}`, "taxonomie");
  if (!rep.ok) throw new ErreurOff("Les fiches additifs sont indisponibles.", true);
  const json = ((await rep.json().catch(() => null)) ?? {}) as Record<string, Brut>;
  return tags.map((t) => normaliserAdditif(t, json[t]));
}

/** Lien vers la fiche OFF ou OBF (pour consulter ou compléter). */
export function lienOff(code: string, famille: Produit["famille"] = "aliment"): string {
  return `${famille === "beaute" ? "https://world.openbeautyfacts.org" : OFF_BASE}/product/${code}`;
}

/** Lien pour ajouter un produit inconnu sur Open Food Facts. */
export function lienAjoutOff(code: string): string {
  return `https://fr.openfoodfacts.org/cgi/product.pl?type=add&code=${code}`;
}

/* ------------------------------------------------------------------ */
/* Open Prices (prix relevés par la communauté)                         */
/* ------------------------------------------------------------------ */

/** API Open Prices (lecture sans compte). */
export const PRIX_BASE = process.env.PRIX_BASE_URL ?? "https://prices.openfoodfacts.org";

/** Normalise un relevé Open Prices ; `null` s'il est inutilisable. */
export function normaliserPrix(brut: Brut): PrixReleve | null {
  const prix = nombre(brut.price);
  const devise = texte(brut.currency);
  const date = texte(brut.date);
  if (prix === undefined || prix <= 0 || !devise || !date) return null;
  const lieu = (brut.location ?? {}) as Brut;
  return {
    prix,
    devise,
    date,
    promo: brut.price_is_discounted === true,
    magasin: texte(lieu.osm_brand) ?? texte(lieu.osm_name),
    ville: texte(lieu.osm_address_city),
    pays: texte(lieu.osm_address_country_code),
    enLigne: lieu.type === "ONLINE",
  };
}

/** Derniers prix relevés pour un produit (en euros), du plus récent au plus ancien. */
export async function lirePrixOff(code: string): Promise<PrixReleve[]> {
  const params = new URLSearchParams({ product_code: code, currency: "EUR", order_by: "-date", size: "50" });
  const rep = await appelerOff(`${PRIX_BASE}/api/v1/prices?${params}`, "prix");
  if (!rep.ok) throw new ErreurOff("Open Prices est indisponible pour le moment.", true);
  const json = (await rep.json().catch(() => null)) as { items?: Brut[] } | null;
  return (json?.items ?? [])
    .map(normaliserPrix)
    .filter((p): p is PrixReleve => p !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
}
