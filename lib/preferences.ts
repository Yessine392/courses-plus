/**
 * « Mes critères » : préférences alimentaires de l'utilisateur et analyse
 * de compatibilité d'un produit.
 *
 * Tout reste sur le téléphone (localStorage). Rien n'est jamais envoyé au
 * serveur : l'analyse se fait entièrement dans le navigateur.
 */
import { allergeneParTag, nomAllergene } from "./allergenes";
import { parfumsAllergisants } from "./cosmetiques";
import { tFr, type Traducteur } from "./i18n";
import type { Candidat, Produit } from "./types";

export interface Criteres {
  allergies: string[]; // tags OFF, ex. "en:milk" (le gluten est géré par sansGluten)
  sansGluten: boolean;
  vegetarien: boolean;
  vegan: boolean;
  sansHuileDePalme: boolean;
  additifsEvites: string[]; // tags OFF, ex. "en:e250"
  eviterUltraTransformes: boolean; // NOVA 4
  prendreEnCompteTraces: boolean;
  /** Cosmétiques : signaler les 26 parfums allergisants à déclaration obligatoire. */
  eviterParfumsAllergisants: boolean;
  son: boolean; // bip discret à la détection
  vibration: boolean;
}

export const CRITERES_PAR_DEFAUT: Criteres = {
  allergies: [],
  sansGluten: false,
  vegetarien: false,
  vegan: false,
  sansHuileDePalme: false,
  additifsEvites: [],
  eviterUltraTransformes: false,
  prendreEnCompteTraces: true,
  eviterParfumsAllergisants: false,
  son: true,
  vibration: true,
};

/** Additifs proposés dans l'écran « Mes critères » (souvent cités dans le débat public). */
// i18n(nom) : noms traduits à l'affichage
export const ADDITIFS_SUGGERES: { tag: string; nom: string }[] = [
  { tag: "en:e250", nom: "E250 Nitrite de sodium" },
  { tag: "en:e252", nom: "E252 Nitrate de potassium" },
  { tag: "en:e171", nom: "E171 Dioxyde de titane" },
  { tag: "en:e951", nom: "E951 Aspartame" },
  { tag: "en:e950", nom: "E950 Acésulfame K" },
  { tag: "en:e955", nom: "E955 Sucralose" },
  { tag: "en:e621", nom: "E621 Glutamate monosodique" },
  { tag: "en:e407", nom: "E407 Carraghénanes" },
  { tag: "en:e466", nom: "E466 Carboxyméthylcellulose" },
  { tag: "en:e433", nom: "E433 Polysorbate 80" },
  { tag: "en:e129", nom: "E129 Rouge allura AC" },
  { tag: "en:e102", nom: "E102 Tartrazine" },
];

const CLE_STOCKAGE = "coursesplus:criteres:v1";

export function chargerCriteres(): Criteres {
  if (typeof window === "undefined") return CRITERES_PAR_DEFAUT;
  try {
    const brut = window.localStorage.getItem(CLE_STOCKAGE);
    return brut ? { ...CRITERES_PAR_DEFAUT, ...JSON.parse(brut) } : CRITERES_PAR_DEFAUT;
  } catch {
    return CRITERES_PAR_DEFAUT;
  }
}

export function enregistrerCriteres(c: Criteres) {
  window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify(c));
  window.dispatchEvent(new Event("coursesplus:criteres"));
}

/** L'utilisateur a-t-il défini au moins un critère alimentaire ? */
export function aDesCriteres(c: Criteres): boolean {
  return (
    c.allergies.length > 0 ||
    c.sansGluten ||
    c.vegetarien ||
    c.vegan ||
    c.sansHuileDePalme ||
    c.additifsEvites.length > 0 ||
    c.eviterUltraTransformes ||
    c.eviterParfumsAllergisants
  );
}

/* ------------------------------------------------------------------ */
/* Analyse                                                              */
/* ------------------------------------------------------------------ */

export type Gravite = "contient" | "traces" | "incertain";

export interface Alerte {
  gravite: Gravite;
  message: string; // phrase courte, lisible par un lecteur d'écran
}

export interface Verdict {
  statut: "compatible" | "attention" | "a-verifier" | "sans-criteres";
  titre: string;
  alertes: Alerte[];
}

type DonneesAnalysables = Pick<Produit, "allergenes" | "traces" | "additifs" | "analyse" | "nova"> & {
  ingredients?: string | null;
  famille?: Produit["famille"];
};

/**
 * Compare un produit aux critères.
 * - « attention » : au moins un élément incompatible ou des traces ;
 * - « a-verifier » : rien d'incompatible trouvé, mais des données manquent ;
 * - « compatible » : toutes les vérifications ont pu être faites.
 */
export function analyserProduit(p: DonneesAnalysables, c: Criteres, t: Traducteur = tFr): Verdict {
  if (!aDesCriteres(c)) {
    return { statut: "sans-criteres", titre: t("Aucun critère défini"), alertes: [] };
  }
  if (p.famille === "beaute") return analyserCosmetique(p, c, t);
  const alertes: Alerte[] = [];
  // Sans liste d'ingrédients, OFF ne peut pas détecter les allergènes de façon fiable.
  const ingredientsConnus = p.ingredients === undefined ? true : Boolean(p.ingredients);

  // 1. Allergènes (le gluten est traité comme une allergie)
  const allergies = new Set(c.allergies);
  if (c.sansGluten) allergies.add("en:gluten");
  for (const tag of allergies) {
    const a = allergeneParTag(tag);
    // En français, l'article (« du lait ») ; dans les autres langues, le nom traduit.
    const nom = t(nomAllergene(tag)).toLocaleLowerCase(t.locale);
    const article = a?.article ?? `de ${nomAllergene(tag).toLowerCase()}`;
    if (p.allergenes.includes(tag)) {
      alertes.push({ gravite: "contient", message: t("Contient {article}", { article, nom }) });
    } else if (c.prendreEnCompteTraces && p.traces.includes(tag)) {
      alertes.push({ gravite: "traces", message: t("Peut contenir des traces {de}", { de: a?.de ?? `de ${nomAllergene(tag).toLowerCase()}`, nom }) });
    }
  }
  if (allergies.size > 0 && !ingredientsConnus) {
    alertes.push({ gravite: "incertain", message: t("Liste des ingrédients absente : allergènes impossibles à vérifier") });
  }

  // 2. Régimes
  if (c.vegan) {
    if (p.analyse.vegan === "non") alertes.push({ gravite: "contient", message: t("Non végan") });
    else if (p.analyse.vegan === "peut-etre") alertes.push({ gravite: "incertain", message: t("Peut-être non végan") });
    else if (p.analyse.vegan === "inconnu") alertes.push({ gravite: "incertain", message: t("Statut végan inconnu") });
  } else if (c.vegetarien) {
    if (p.analyse.vegetarien === "non") alertes.push({ gravite: "contient", message: t("Non végétarien") });
    else if (p.analyse.vegetarien === "peut-etre") alertes.push({ gravite: "incertain", message: t("Peut-être non végétarien") });
    else if (p.analyse.vegetarien === "inconnu") alertes.push({ gravite: "incertain", message: t("Statut végétarien inconnu") });
  }
  if (c.sansHuileDePalme) {
    if (p.analyse.huileDePalme === "oui") alertes.push({ gravite: "contient", message: t("Contient de l'huile de palme") });
    else if (p.analyse.huileDePalme === "peut-etre") alertes.push({ gravite: "incertain", message: t("Peut contenir de l'huile de palme") });
    else if (p.analyse.huileDePalme === "inconnu") alertes.push({ gravite: "incertain", message: t("Présence d'huile de palme inconnue") });
  }

  // 3. Additifs à éviter
  for (const tag of c.additifsEvites) {
    if (p.additifs.includes(tag)) {
      alertes.push({ gravite: "contient", message: t("Contient l'additif {code}", { code: tag.replace(/^en:/, "").toUpperCase() }) });
    }
  }

  // 4. Ultra-transformation
  if (c.eviterUltraTransformes) {
    if (p.nova === 4) alertes.push({ gravite: "contient", message: t("Produit ultra-transformé (NOVA 4)") });
    else if (p.nova === null) alertes.push({ gravite: "incertain", message: t("Degré de transformation inconnu") });
  }

  return conclure(alertes, t);
}

/** Cosmétiques : seuls les critères qui ont un sens pour eux (parfums allergisants, végan). */
function analyserCosmetique(p: DonneesAnalysables, c: Criteres, t: Traducteur): Verdict {
  const alertes: Alerte[] = [];
  if (c.eviterParfumsAllergisants) {
    if (!p.ingredients) {
      alertes.push({ gravite: "incertain", message: t("Liste des ingrédients absente : parfums impossibles à vérifier") });
    } else {
      const trouves = parfumsAllergisants(p.ingredients);
      if (trouves.length === 1) alertes.push({ gravite: "contient", message: t("Contient un parfum allergisant ({nom})", { nom: trouves[0].nom }) });
      else if (trouves.length > 1) alertes.push({ gravite: "contient", message: t("Contient {n} parfums allergisants", { n: trouves.length }) });
    }
  }
  if (c.vegan) {
    if (p.analyse.vegan === "non") alertes.push({ gravite: "contient", message: t("Non végan") });
    else if (p.analyse.vegan !== "oui") alertes.push({ gravite: "incertain", message: t("Statut végan inconnu") });
  }
  // Critères alimentaires seulement : rien à vérifier sur un cosmétique.
  if (!c.eviterParfumsAllergisants && !c.vegan) {
    return { statut: "sans-criteres", titre: t("Vos critères concernent l'alimentation"), alertes: [] };
  }
  return conclure(alertes, t);
}

function conclure(alertes: Alerte[], t: Traducteur): Verdict {
  const bloquantes = alertes.filter((a) => a.gravite !== "incertain");
  if (bloquantes.length > 0) {
    return { statut: "attention", titre: t("Attention : {message}", { message: premiereMinuscule(bloquantes[0].message) }), alertes };
  }
  if (alertes.length > 0) {
    return { statut: "a-verifier", titre: t("À vérifier sur l'étiquette"), alertes };
  }
  return { statut: "compatible", titre: t("Compatible avec vos critères"), alertes };
}

function premiereMinuscule(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Un candidat (alternative) est-il acceptable vis-à-vis des critères ? */
export function candidatAcceptable(c: Candidat, criteres: Criteres): boolean {
  const v = analyserProduit({ ...c, ingredients: c.ingredientsConnus ? "connus" : null }, criteres);
  // On ne recommande que des produits dont on a pu vérifier les critères.
  return v.statut === "compatible" || v.statut === "sans-criteres";
}
