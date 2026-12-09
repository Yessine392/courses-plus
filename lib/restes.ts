/**
 * Idées pour finir un produit avant qu'il ne soit trop tard.
 *
 * Choisies sur le téléphone, sans service extérieur : d'après les catégories
 * Open Food Facts du produit scanné, sinon d'après les mots de son nom
 * (articles saisis à la main, comme « restes de poulet »).
 */
export interface FamilleRestes {
  cle: string;
  nom: string;
  categories: string[]; // catégories Open Food Facts (en:…)
  mots: string[]; // mots du nom, sans accents, en minuscules
  idees: string[];
  conserver?: string; // astuce de conservation
}

// i18n(nom,idees,conserver) : textes traduits à l'affichage
export const FAMILLES: FamilleRestes[] = [
  {
    cle: "pain",
    nom: "Pain",
    categories: ["en:breads", "en:sliced-breads", "en:baguettes", "en:brioches", "en:viennoiseries"],
    mots: ["pain", "baguette", "brioche", "mie", "viennoiserie", "croissant"],
    idees: ["Pain perdu, sucré ou salé", "Croûtons grillés pour une soupe ou une salade", "Chapelure maison (pain sec mixé)", "Pudding de pain aux fruits"],
    conserver: "Le pain se congèle très bien, en tranches.",
  },
  {
    cle: "yaourt",
    nom: "Yaourts",
    categories: ["en:yogurts", "en:fermented-milk-products", "en:fromage-blanc", "en:skyr"],
    mots: ["yaourt", "yogourt", "fromage blanc", "skyr", "faisselle"],
    idees: ["Gâteau au yaourt (le pot sert de mesure)", "Sauce au concombre et à l'ail (façon tzatziki)", "Smoothie avec des fruits mûrs", "Marinade pour du poulet, à l'indienne"],
  },
  {
    cle: "lait",
    nom: "Lait",
    categories: ["en:milks", "en:plant-based-milks"],
    mots: ["lait", "boisson vegetale", "boisson avoine", "boisson soja"],
    idees: ["Crêpes ou pancakes", "Béchamel pour un gratin", "Riz au lait", "Flan ou crème dessert"],
    conserver: "Le lait se congèle (en bouteille pas trop remplie) ; secouez-le après décongélation.",
  },
  {
    cle: "creme",
    nom: "Crème",
    categories: ["en:creams", "en:fresh-creams", "en:cooking-creams"],
    mots: ["creme"],
    idees: ["Sauce pour des pâtes (crème, ail, herbes)", "Quiche ou tarte salée", "Velouté de légumes plus onctueux", "Gratin dauphinois"],
  },
  {
    cle: "fromage",
    nom: "Fromage",
    categories: ["en:cheeses"],
    mots: ["fromage", "emmental", "comte", "mozzarella", "chevre", "camembert", "brie", "raclette", "feta", "parmesan"],
    idees: ["Gratin de légumes ou de pâtes", "Croque-monsieur", "Quiche ou cake salé", "Pizza maison « fond de frigo »"],
    conserver: "Le fromage râpé se congèle et s'utilise directement en cuisson.",
  },
  {
    cle: "charcuterie",
    nom: "Jambon et charcuterie",
    categories: ["en:hams", "en:prepared-meats", "en:sausages", "en:bacon"],
    mots: ["jambon", "lardon", "bacon", "saucisse", "chorizo", "saucisson", "blanc de dinde"],
    idees: ["Omelette ou frittata", "Quiche lorraine ou cake salé", "Pâtes à la crème et au jambon", "Croque-monsieur ou wraps"],
  },
  {
    cle: "viande",
    nom: "Viande",
    categories: ["en:meats", "en:beef", "en:pork", "en:minced-meats"],
    mots: ["viande", "steak", "boeuf", "porc", "veau", "agneau", "hache", "roti"],
    idees: ["Cuire aujourd'hui puis congeler le plat cuisiné", "Sauce bolognaise ou chili", "Hachis parmentier", "Farce pour des légumes (tomates, courgettes)"],
    conserver: "Cuite, la viande se garde 3 jours au frais ou se congèle.",
  },
  {
    cle: "volaille",
    nom: "Volaille",
    categories: ["en:poultries", "en:chickens", "en:chicken-breasts", "en:turkeys"],
    mots: ["poulet", "dinde", "volaille", "canard"],
    idees: ["Salade composée ou sandwichs", "Wraps ou fajitas", "Riz sauté aux légumes", "Soupe ou bouillon avec les restes"],
  },
  {
    cle: "poisson",
    nom: "Poisson",
    categories: ["en:fishes", "en:seafood", "en:smoked-salmons"],
    mots: ["poisson", "saumon", "cabillaud", "thon", "truite", "crevette", "colin", "merlu"],
    idees: ["Rillettes de poisson (avec fromage frais et citron)", "Brandade ou parmentier de poisson", "Quiche au saumon et aux poireaux", "Pâtes ou riz au poisson"],
  },
  {
    cle: "oeufs",
    nom: "Œufs",
    categories: ["en:eggs", "en:chicken-eggs"],
    mots: ["oeuf", "oeufs"],
    idees: ["Omelette ou frittata « fond de frigo »", "Œufs durs pour une salade", "Gâteau ou crêpes", "Shakshuka (œufs dans une sauce tomate)"],
  },
  {
    cle: "legumes",
    nom: "Légumes",
    categories: ["en:vegetables", "en:fresh-vegetables", "en:frozen-vegetables", "en:leaf-vegetables"],
    mots: ["legume", "courgette", "carotte", "poireau", "brocoli", "chou", "epinard", "poivron", "aubergine", "champignon", "haricot", "potiron", "courge", "navet", "celeri"],
    idees: ["Soupe ou velouté", "Poêlée ou wok", "Gratin ou tian", "Curry de légumes"],
    conserver: "Blanchis 2 minutes dans l'eau bouillante, la plupart des légumes se congèlent.",
  },
  {
    cle: "salade",
    nom: "Salade et herbes",
    categories: ["en:salads", "en:lettuces", "en:aromatic-plants", "en:herbs"],
    mots: ["salade", "laitue", "roquette", "mache", "basilic", "persil", "coriandre", "ciboulette", "menthe"],
    idees: ["Pesto (herbes, huile, fromage, noix)", "Velouté de salade un peu flétrie", "Beurre aux herbes", "Taboulé ou salade de céréales"],
    conserver: "Les herbes hachées se congèlent dans un bac à glaçons avec un peu d'huile.",
  },
  {
    cle: "tomate",
    nom: "Tomates",
    categories: ["en:tomatoes", "en:tomato-sauces"],
    mots: ["tomate", "coulis", "sauce tomate"],
    idees: ["Sauce tomate maison", "Pizza ou bruschetta", "Shakshuka", "Gaspacho ou soupe de tomates"],
  },
  {
    cle: "banane",
    nom: "Bananes",
    categories: ["en:bananas"],
    mots: ["banane"],
    idees: ["Banana bread", "Pancakes à la banane", "Smoothie", "Glace express (banane congelée mixée)"],
  },
  {
    cle: "fruits",
    nom: "Fruits",
    categories: ["en:fruits", "en:fresh-fruits", "en:apples", "en:pears", "en:berries"],
    mots: ["fruit", "pomme", "poire", "fraise", "framboise", "peche", "abricot", "prune", "raisin", "kiwi", "mangue", "orange", "clementine"],
    idees: ["Compote", "Crumble", "Smoothie", "Salade de fruits ou confiture express"],
    conserver: "Coupés en morceaux, les fruits se congèlent pour des smoothies.",
  },
  {
    cle: "pates-riz",
    nom: "Pâtes, riz et céréales cuits",
    categories: ["en:pastas", "en:fresh-pastas", "en:rices", "en:cereal-grains", "en:gnocchi"],
    mots: ["pate", "pates", "riz", "semoule", "quinoa", "boulgour", "gnocchi", "ravioli"],
    idees: ["Gratin de pâtes", "Riz sauté aux légumes et à l'œuf", "Salade de pâtes ou de céréales", "Galettes ou croquettes poêlées"],
  },
  {
    cle: "jus",
    nom: "Jus et boissons",
    categories: ["en:fruit-juices", "en:juices", "en:smoothies"],
    mots: ["jus", "nectar", "smoothie"],
    idees: ["Sorbet ou granité", "Glaçons parfumés", "Marinade ou sauce aigre-douce", "Gâteau imbibé"],
  },
  {
    cle: "plat",
    nom: "Plats préparés et restes",
    categories: ["en:meals", "en:prepared-meals", "en:soups", "en:pizzas"],
    mots: ["reste", "plat", "soupe", "pizza", "lasagne", "gratin", "quiche", "hachis", "couscous", "chili"],
    idees: ["À réchauffer pour le prochain repas", "Garniture de wraps ou de tartes", "À congeler en portions", "Base d'une soupe ou d'un gratin"],
    conserver: "Un plat cuisiné se garde 2 à 3 jours au frais, ou se congèle en portions.",
  },
];

/** Idées générales, quand aucune famille ne correspond. */
export const IDEES_GENERALES: FamilleRestes = {
  cle: "general",
  nom: "Fond de frigo",
  categories: [],
  mots: [],
  idees: ["Omelette ou frittata « fond de frigo »", "Quiche ou cake salé", "Soupe ou velouté", "Pizza ou tarte maison"],
  conserver: "Beaucoup de produits se congèlent avant leur date limite : notez la date de congélation.",
};

const sansAccents = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe");

/** Familles qui correspondent au produit (catégories d'abord, puis mots du nom). Au moins une : la famille générale. */
export function famillesPour(p: { libelle: string; categories?: string[] }): FamilleRestes[] {
  const categories = new Set(p.categories ?? []);
  // La catégorie la plus précise gagne : on parcourt les familles et on garde l'ordre de la liste.
  const parCategorie = FAMILLES.filter((f) => f.categories.some((c) => categories.has(c)));
  if (parCategorie.length) return parCategorie.slice(0, 2);
  const nom = ` ${sansAccents(p.libelle).replace(/oe/g, "oe").replace(/[^a-z0-9]+/g, " ")} `;
  const parMots = FAMILLES.filter((f) => f.mots.some((m) => new RegExp(`\\s${m}s?\\s`).test(nom)));
  return parMots.length ? parMots.slice(0, 2) : [IDEES_GENERALES];
}
