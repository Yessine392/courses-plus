import { expect, test } from "@playwright/test";

test.describe("téléphone en anglais", () => {
  test.use({ locale: "en-GB" });

  test("l'appli suit la langue du téléphone, la fiche produit aussi", async ({ page }) => {
    await page.goto("/produit/3017624010701");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Ingredients" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Expiry date" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Scan" })).toBeVisible();
    // Les données de la fiche restent celles d'Open Food Facts, en anglais quand la communauté les a traduites.
    await expect(page.getByRole("heading", { name: /Nutella/ }).first()).toBeVisible();
    await expect(page.getByText(/Sugar, palm oil/)).toBeVisible();
    await expect(page.locator("mark", { hasText: "HAZELNUTS" })).toBeVisible();
  });
});

test("choisir l'arabe dans Critères : interface de droite à gauche, choix gardé", async ({ page }) => {
  await page.goto("/criteres");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { name: "معاييري" })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("link", { name: "القائمة" })).toBeVisible();

  // Retour à la langue du téléphone (français ici).
  await page.getByRole("button", { name: "لغة الهاتف" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Mes critères" })).toBeVisible();
});
