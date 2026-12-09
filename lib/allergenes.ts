/**
 * Les 14 allergènes à déclaration obligatoire (règlement UE n° 1169/2011),
 * avec leurs identifiants Open Food Facts (`allergens_tags`) et des mots-clés
 * français (et anglais, quand la fiche n'a que des ingrédients en anglais) servant
 * à les surligner dans la liste d'ingrédients.
 */

export interface Allergene {
  tag: string; // identifiant OFF
  nom: string; // libellé court
  article: string; // « du lait », « des œufs » : pour les phrases
  de: string; // « de lait », « d'œufs » : pour « traces de… »
  motsCles: string[]; // racines recherchées dans le texte des ingrédients
}

// i18n(nom) : noms traduits à l'affichage
export const ALLERGENES: Allergene[] = [
  { tag: "en:gluten", de: "de gluten", nom: "Gluten", article: "du gluten", motsCles: ["gluten", "blé", "ble", "froment", "seigle", "orge", "avoine", "épeautre", "epeautre", "kamut", "malt", "wheat", "barley", "rye", "oat", "spelt"] },
  { tag: "en:milk", de: "de lait", nom: "Lait", article: "du lait", motsCles: ["lait", "lactose", "lactosérum", "lactoserum", "beurre", "crème", "creme", "fromage", "caséin", "casein", "babeurre", "yaourt", "petit-lait", "milk", "lactose", "butter", "cream", "cheese", "whey", "casein"] },
  { tag: "en:eggs", de: "d'œufs", nom: "Œufs", article: "des œufs", motsCles: ["œuf", "oeuf", "ovalbumine", "lysozyme", "egg"] },
  { tag: "en:nuts", de: "de fruits à coque", nom: "Fruits à coque", article: "des fruits à coque", motsCles: ["noisette", "amande", "noix", "pistache", "cajou", "pécan", "pecan", "macadamia", "fruits à coque", "hazelnut", "almond", "walnut", "cashew", "pistachio", "nuts"] },
  { tag: "en:peanuts", de: "d'arachide", nom: "Arachides", article: "de l'arachide", motsCles: ["arachide", "cacahuète", "cacahuete", "peanut"] },
  { tag: "en:soybeans", de: "de soja", nom: "Soja", article: "du soja", motsCles: ["soja", "soya", "soy", "soya"] },
  { tag: "en:fish", de: "de poisson", nom: "Poisson", article: "du poisson", motsCles: ["poisson", "anchois", "thon", "saumon", "cabillaud", "colin", "merlu", "sardine", "maquereau", "fish"] },
  { tag: "en:crustaceans", de: "de crustacés", nom: "Crustacés", article: "des crustacés", motsCles: ["crustacé", "crustace", "crevette", "crabe", "homard", "langoustine", "écrevisse", "ecrevisse", "shrimp", "prawn", "crab", "lobster"] },
  { tag: "en:molluscs", de: "de mollusques", nom: "Mollusques", article: "des mollusques", motsCles: ["mollusque", "moule", "huître", "huitre", "calmar", "seiche", "poulpe", "escargot", "coquille saint-jacques"] },
  { tag: "en:celery", de: "de céleri", nom: "Céleri", article: "du céleri", motsCles: ["céleri", "celeri", "celery"] },
  { tag: "en:mustard", de: "de moutarde", nom: "Moutarde", article: "de la moutarde", motsCles: ["moutarde", "mustard"] },
  { tag: "en:sesame-seeds", de: "de sésame", nom: "Sésame", article: "du sésame", motsCles: ["sésame", "sesame", "sesame"] },
  { tag: "en:lupin", de: "de lupin", nom: "Lupin", article: "du lupin", motsCles: ["lupin"] },
  { tag: "en:sulphur-dioxide-and-sulphites", de: "de sulfites", nom: "Sulfites", article: "des sulfites", motsCles: ["sulfite", "anhydride sulfureux", "disulfite", "métabisulfite", "metabisulfite", "sulphite", "sulfite"] },
];

const PAR_TAG = new Map(ALLERGENES.map((a) => [a.tag, a]));

export function allergeneParTag(tag: string): Allergene | undefined {
  return PAR_TAG.get(tag);
}

/** Libellé lisible d'un tag d'allergène, même hors liste réglementaire. */
export function nomAllergene(tag: string): string {
  return PAR_TAG.get(tag)?.nom ?? joliTag(tag);
}

/** « en:some-thing » → « Some thing » (dernier recours d'affichage). */
export function joliTag(tag: string): string {
  const s = tag.replace(/^[a-z]{2}:/, "").replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface Segment {
  texte: string;
  allergene: boolean;
}

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Découpe la liste d'ingrédients en segments, en marquant les mots liés aux
 * allergènes présents dans le produit (et aux traces). Les mots déjà écrits
 * entre underscores par OFF (`_lait_`) sont aussi reconnus.
 */
export function segmenterIngredients(texte: string, tags: string[]): Segment[] {
  const mots = tags.flatMap((t) => PAR_TAG.get(t)?.motsCles ?? []);
  // On enlève les underscores utilisés par OFF pour signaler les allergènes,
  // en mémorisant ces mots pour les surligner aussi.
  const soulignes = [...texte.matchAll(/_([^_]+)_/g)].map((m) => m[1]);
  const propre = texte.replace(/_([^_]+)_/g, "$1");
  const motifs = [...new Set([...mots, ...soulignes])].filter(Boolean).sort((a, b) => b.length - a.length);
  if (motifs.length === 0) return [{ texte: propre, allergene: false }];

  // Racines : « noisette » trouve aussi « noisettes ». Insensible à la casse.
  const re = new RegExp(`(${motifs.map(echapper).join("|")})[a-zàâäéèêëîïôöùûüç]*`, "giu");
  const segments: Segment[] = [];
  let dernier = 0;
  for (const m of propre.matchAll(re)) {
    const debut = m.index ?? 0;
    // On ne surligne qu'en début de mot (évite « lait » dans « laitue »… qui reste rare ; et « noix » dans « noixcoco »).
    const avant = debut > 0 ? propre[debut - 1] : " ";
    if (/[\p{L}]/u.test(avant)) continue;
    if (/^laitue/i.test(m[0])) continue;
    if (debut > dernier) segments.push({ texte: propre.slice(dernier, debut), allergene: false });
    segments.push({ texte: m[0], allergene: true });
    dernier = debut + m[0].length;
  }
  if (dernier < propre.length) segments.push({ texte: propre.slice(dernier), allergene: false });
  return segments;
}
