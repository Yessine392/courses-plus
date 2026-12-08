/**
 * Lighthouse CI : mesure les pages principales sur l'appli construite, avec le
 * faux Open Food Facts (aucun appel extérieur). Médiane des scores de 3 passages
 * (le premier passage sur une fiche remplit le cache du serveur).
 * Seuil bloquant : 90 en performance (pour arrêter une régression),
 * 100 attendu en accessibilité. Objectif visé : 95 et plus.
 */
const FAUX = "http://localhost:4100";
module.exports = {
  ci: {
    collect: {
      startServerCommand: `node scripts/faux-off.mjs & OFF_BASE_URL=${FAUX} OFF_SEARCH_URL=${FAUX} OBF_BASE_URL=${FAUX}/obf PRIX_BASE_URL=${FAUX}/prix npx next start -p 3200`,
      startServerReadyPattern: "Ready",
      url: [
        "http://localhost:3200/",
        "http://localhost:3200/produit/3017624010701",
        "http://localhost:3200/liste",
        "http://localhost:3200/criteres",
        "http://localhost:3200/placard",
      ],
      numberOfRuns: 3,
      settings: { chromeFlags: "--no-sandbox --headless=new" },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9, aggregationMethod: "median" }],
        "categories:accessibility": ["error", { minScore: 1, aggregationMethod: "median" }],
        "categories:best-practices": ["warn", { minScore: 0.95, aggregationMethod: "median" }],
        "categories:seo": ["warn", { minScore: 0.95, aggregationMethod: "median" }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
