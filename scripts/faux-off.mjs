// Faux serveur Open Food Facts pour tester l'appli sans réseau :
//   node scripts/faux-off.mjs   puis
//   OFF_BASE_URL=http://localhost:4100 OFF_SEARCH_URL=http://localhost:4100 \
//   OBF_BASE_URL=http://localhost:4100/obf PRIX_BASE_URL=http://localhost:4100/prix npm run dev
// Codes connus : 3017624010701 (pâte à tartiner) ; 3600523614455 (gel douche, Open Beauty Facts
// sous /obf) ; tout autre code → produit inconnu. Prix Open Prices sous /prix.
import http from "node:http";

const produit = {
  code: "3017624010701",
  product_name: "Nutella",
  brands: "Ferrero",
  quantity: "400 g",
  image_front_url: null,
  nutriscore_grade: "e",
  nova_group: 4,
  ecoscore_grade: "d",
  ingredients_text_fr: "Sucre, huile de palme, _NOISETTES_ 13%, _lait_ écrémé en poudre 8,7%, cacao maigre 7,4%, émulsifiants : lécithines [_soja_], vanilline.",
  ingredients_text_en: "Sugar, palm oil, _HAZELNUTS_ 13%, skimmed _milk_ powder 8.7%, fat-reduced cocoa 7.4%, emulsifier: lecithins [_soya_], vanillin.",
  ingredients_analysis_tags: ["en:palm-oil", "en:non-vegan", "en:vegetarian"],
  additives_tags: ["en:e322"],
  allergens_tags: ["en:milk", "en:nuts", "en:soybeans"],
  traces_tags: [],
  labels_tags: ["en:no-gluten", "en:green-dot"],
  origins: "",
  manufacturing_places: "Villers-Écalles, France",
  categories_hierarchy: ["en:breakfasts", "en:spreads", "en:sweet-spreads", "en:hazelnut-spreads", "en:chocolate-spreads", "en:cocoa-and-hazelnuts-spreads"],
  nutrient_levels: { fat: "high", salt: "low", "saturated-fat": "high", sugars: "high" },
  nutriments: { "energy-kcal_100g": 539, fat_100g: 30.9, "saturated-fat_100g": 10.6, carbohydrates_100g: 57.5, sugars_100g: 56.3, proteins_100g: 6.3, salt_100g: 0.107 },
  last_modified_t: 1790963552,
};
const cosmetique = {
  code: "3600523614455",
  product_name: "Gel douche fleur d'oranger",
  brands: "Exemple",
  quantity: "250 ml",
  ingredients_text: "Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Parfum, Sodium Chloride, Limonene, Linalool, Citral.",
  ingredients_analysis_tags: ["en:vegan"],
  labels_tags: [],
  categories_hierarchy: ["en:shower-gels"],
  last_modified_t: 1790963552,
};
const candidats = [
  { code: "3330720237361", product_name: "Pâte à tartiner noisettes", brands: "Georgelin", nutriscore_grade: "e", nova_group: 4 },
  { code: "1111111111116", product_name: "Purée de noisettes", brands: "Jean Hervé", nutriscore_grade: "c", nova_group: 1, ingredients_analysis_tags: ["en:vegan"] },
  { code: "2222222222222", product_name: "Pâte à tartiner cacao allégée", brands: "Bio Village", nutriscore_grade: "d", nova_group: 3 },
  { code: "3333333333333", product_name: "Tartinade noisette sans sucre ajouté", brands: "Exemple", nutriscore_grade: "c", nova_group: 3, allergens_tags: ["en:milk"] },
];

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    res.setHeader("Content-Type", "application/json");
    console.log(req.method, url.pathname, req.headers["user-agent"]);
    if (url.pathname.startsWith("/obf/api/v3/product/")) {
      const code = url.pathname.split("/").pop();
      if (code === cosmetique.code) return res.end(JSON.stringify({ code, status: "success", result: { id: "product_found" }, product: cosmetique }));
      res.statusCode = 404;
      return res.end(JSON.stringify({ code, status: "failure", result: { id: "product_not_found" }, errors: [] }));
    }
    if (url.pathname.startsWith("/api/v3/product/")) {
      const code = url.pathname.split("/").pop();
      if (code === produit.code) return res.end(JSON.stringify({ code, status: "success", result: { id: "product_found" }, product: produit }));
      res.statusCode = 404;
      return res.end(JSON.stringify({ code, status: "failure", result: { id: "product_not_found" }, errors: [] }));
    }
    if (url.pathname === "/prix/api/v1/prices") {
      const items = url.searchParams.get("product_code") === produit.code
        ? [
            { price: 3.89, currency: "EUR", date: "2026-11-28", price_is_discounted: false, location: { type: "OSM", osm_brand: "Carrefour", osm_address_city: "Lyon", osm_address_country_code: "FR" } },
            { price: 3.49, currency: "EUR", date: "2026-11-12", price_is_discounted: true, location: { type: "OSM", osm_name: "Intermarché", osm_address_city: "Nantes", osm_address_country_code: "FR" } },
            { price: 4.15, currency: "EUR", date: "2026-10-03", price_is_discounted: false, location: { type: "ONLINE" } },
          ]
        : [];
      return res.end(JSON.stringify({ items, page: 1, pages: 1, size: items.length, total: items.length }));
    }
    // Search-a-licious (recherche) : réponse au format { hits: [...] }
    if (url.pathname === "/search") return res.end(JSON.stringify({ count: candidats.length, hits: candidats.map((c) => ({ ingredients_n: 3, ...c })) }));
    if (url.pathname === "/api/v2/taxonomy")
      return res.end(
        JSON.stringify({
          "en:e322": { name: { fr: "E322 - Lécithines", en: "E322 - Lecithins" }, additives_classes: { en: "en:antioxidant, en:emulsifier" } },
        }),
      );
    res.statusCode = 404;
    res.end("{}");
  })
  .listen(4100, () => console.log("Faux Open Food Facts sur http://localhost:4100"));
