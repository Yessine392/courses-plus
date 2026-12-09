import { expect, test } from "@playwright/test";

const NUTELLA = "3017624010701";

async function scannerALaMain(page: import("@playwright/test").Page, code: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Saisir le code", exact: true }).click();
  await page.getByPlaceholder("0000000000000").fill(code);
  await page.getByRole("button", { name: "Rechercher" }).click();
}

test("en magasin : scanner un produit de la liste le coche", async ({ page }) => {
  await page.goto("/liste");
  await page.getByPlaceholder("Ajouter un article…").fill("nutella");
  await page.getByRole("button", { name: "Ajouter à la liste" }).click();
  await expect(page.getByRole("checkbox", { name: "nutella" })).toBeVisible();

  // Article écrit à la main : l'appli propose de le cocher.
  await scannerALaMain(page, NUTELLA);
  const carte = page.getByRole("dialog", { name: "Nutella" });
  await carte.getByRole("button", { name: "Cocher « nutella » dans ma liste" }).click();
  await expect(carte.getByText("Coché dans votre liste : nutella")).toBeVisible();

  await page.goto("/liste");
  await expect(page.getByRole("checkbox", { name: "nutella, acheté" })).toBeChecked();
});

test("sauvegarde dans un fichier puis restauration sur un « nouveau téléphone »", async ({ page, browser }) => {
  await page.goto("/liste");
  await page.getByPlaceholder("Ajouter un article…").fill("Pommes");
  await page.getByRole("button", { name: "Ajouter à la liste" }).click();
  await expect(page.getByRole("checkbox", { name: "Pommes" })).toBeVisible();

  await page.goto("/criteres");
  const [telechargement] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Enregistrer une sauvegarde" }).click()]);
  expect(telechargement.suggestedFilename()).toMatch(/^courses-plus-\d{4}-\d{2}-\d{2}\.json$/);
  const chemin = await telechargement.path();

  // Nouveau téléphone : stockage vide.
  const neuf = await browser.newContext({ baseURL: "http://localhost:3100", locale: "fr-FR" });
  const page2 = await neuf.newPage();
  await page2.goto("/criteres");
  await page2.locator('input[type="file"]').setInputFiles(chemin);
  await expect(page2.getByRole("status").filter({ hasText: "Restauration terminée" })).toContainText("1 article de liste");
  await page2.goto("/liste");
  await expect(page2.getByRole("checkbox", { name: "Pommes" })).toBeVisible();
  await neuf.close();
});
