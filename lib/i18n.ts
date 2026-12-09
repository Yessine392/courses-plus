/**
 * Traductions : le texte français sert de clé. Les dictionnaires anglais et arabe
 * associent chaque phrase française à sa traduction ; une phrase absente reste en français.
 * Les variables s'écrivent {nom} : t("{n} produits", { n: 3 }).
 */
export type Langue = "fr" | "en" | "ar";
export type Dico = Record<string, string>;

export const LANGUES: { code: Langue; nom: string; dir: "ltr" | "rtl"; locale: string }[] = [
  { code: "fr", nom: "Français", dir: "ltr", locale: "fr-FR" },
  { code: "en", nom: "English", dir: "ltr", locale: "en-GB" },
  // Chiffres latins : ceux que l'on lit sur les étiquettes en France.
  { code: "ar", nom: "العربية", dir: "rtl", locale: "ar-u-nu-latn" },
];

export const estLangue = (v: unknown): v is Langue => v === "fr" || v === "en" || v === "ar";

export type Variables = Record<string, string | number>;

/** Fonction de traduction, qui connaît aussi sa langue (pour les dates, nombres, listes). */
export type Traducteur = ((fr: string, vars?: Variables) => string) & { langue: Langue; locale: string; dir: "ltr" | "rtl" };

function remplir(texte: string, vars?: Variables): string {
  if (!vars) return texte;
  return texte.replace(/\{(\w+)\}/g, (m, nom: string) => (nom in vars ? String(vars[nom]) : m));
}

export function creerTraducteur(langue: Langue, dico?: Dico): Traducteur {
  const info = LANGUES.find((l) => l.code === langue) ?? LANGUES[0];
  const t = ((fr: string, vars?: Variables) => remplir((langue !== "fr" && dico?.[fr]) || fr, vars)) as Traducteur;
  t.langue = info.code;
  t.locale = info.locale;
  t.dir = info.dir;
  return t;
}

/** Traducteur par défaut (français), utilisé côté serveur et dans les tests. */
export const tFr: Traducteur = creerTraducteur("fr");

/** Pluriel simple : t(un) si n vaut 1 (ou 0 en français), t(plusieurs) sinon, avec {n} rempli. */
export function pluriel(t: Traducteur, n: number, un: string, plusieurs: string, vars?: Variables): string {
  const forme = new Intl.PluralRules(t.locale).select(n) === "one" ? un : plusieurs;
  return t(forme, { n, ...vars });
}

/** « a, b et c » dans la langue du traducteur. */
export function enumererListe(t: Traducteur, elements: string[]): string {
  return new Intl.ListFormat(t.locale, { style: "long", type: "conjunction" }).format(elements);
}

/** Marque un texte à traduire plus tard (constante) : ne fait rien, sert à l'extraction des clés. */
export const fr = <S extends string>(s: S): S => s;

/** Nom du produit dans la langue de l'appli quand la communauté l'a saisi, sinon le nom habituel. */
export function nomDansLaLangue(p: { nom: string | null; traductions?: Partial<Record<"en" | "ar", { nom?: string }>> }, t: Traducteur): string | null {
  return (t.langue !== "fr" && p.traductions?.[t.langue]?.nom) || p.nom;
}

/** Liste d'ingrédients dans la langue de l'appli si elle existe, sinon celle de la fiche. */
export function ingredientsDansLaLangue(
  p: { ingredients: string | null; traductions?: Partial<Record<"en" | "ar", { ingredients?: string }>> },
  t: Traducteur,
): string | null {
  return (t.langue !== "fr" && p.traductions?.[t.langue]?.ingredients) || p.ingredients;
}
