/**
 * Tests de bout en bout : l'appli construite (`next build`) tourne avec un faux
 * Open Food Facts (scripts/faux-off.mjs), sans réseau extérieur.
 * Lancer : npm run build && npm run e2e
 */
import { defineConfig, devices } from "@playwright/test";

const FAUX = "http://localhost:4100";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Téléphone réglé en français : les tests lisent les textes de l'interface (voir e2e/langues.spec.ts pour les autres langues).
  use: { baseURL: "http://localhost:3100", trace: "off", ...devices["Pixel 7"], locale: "fr-FR" },
  webServer: [
    { command: "node scripts/faux-off.mjs", url: `${FAUX}/search`, reuseExistingServer: !process.env.CI },
    {
      command: "npx next start -p 3100",
      url: "http://localhost:3100/a-propos",
      reuseExistingServer: !process.env.CI,
      env: { OFF_BASE_URL: FAUX, OFF_SEARCH_URL: FAUX, OBF_BASE_URL: `${FAUX}/obf`, PRIX_BASE_URL: `${FAUX}/prix` },
    },
  ],
});
