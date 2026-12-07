import { expect, test } from "@playwright/test";

const NUTELLA = "3017624010701";

test("sans caméra : saisie manuelle, carte résultat puis fiche complète", async ({ page }) => {
  await page.goto("/");
  // Le navigateur de test n'a pas de caméra : l'appli le dit et propose la saisie.
  await expect(page.getByRole("heading", { name: "Aucune caméra trouvée" })).toBeVisible();
  await page.getByRole("button", { name: "Saisir le code", exact: true }).click();
  await page.getByPlaceholder("0000000000000").fill(NUTELLA);
  await page.getByRole("button", { name: "Rechercher" }).click();
  const carte = page.getByRole("dialog", { name: "Nutella" });
  await expect(carte).toBeVisible();
  await expect(carte.getByText("Produit ultra-transformé, riche en sucres et matières grasses", { exact: false }).first()).toBeVisible();
  await carte.getByRole("link", { name: "Voir la fiche complète" }).click();
  await expect(page).toHaveURL(new RegExp(`/produit/${NUTELLA}$`));
  await expect(page.getByRole("heading", { name: "Meilleures alternatives" })).toBeVisible();
  await expect(page.getByText("Purée de noisettes")).toBeVisible();
  await expect(page.getByText("Prix habituel")).toBeVisible();
});

test("la fiche est rendue par le serveur (présente dans le HTML reçu)", async ({ request }) => {
  const html = await (await request.get(`/produit/${NUTELLA}`)).text();
  expect(html).toContain("Nutella");
  expect(html).toContain("Produit ultra-transformé, riche en sucres");
});

test("produit inconnu : invitation à l'ajouter sur Open Food Facts", async ({ page }) => {
  await page.goto("/produit/1234567890128");
  await expect(page.getByText("Ce produit n'est pas encore dans la base commune")).toBeVisible();
  await expect(page.getByRole("link", { name: "L'ajouter sur Open Food Facts" })).toBeVisible();
});

test("critère Lait : la fiche affiche « Attention »", async ({ page }) => {
  await page.goto("/criteres");
  await page.getByRole("button", { name: "Lait", exact: true }).click();
  await page.goto(`/produit/${NUTELLA}`);
  await expect(page.getByText("Attention : contient du lait")).toBeVisible();
});

test("cosmétique : fiche Open Beauty Facts avec parfums allergisants", async ({ page }) => {
  await page.goto("/produit/3600523614455");
  await expect(page.getByText("Cosmétique · Open Beauty Facts")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Parfums allergisants" })).toBeVisible();
  await expect(page.getByText("Limonène")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nutrition" })).toHaveCount(0);
});

test("liste : ajout, persistance, partage par lien puis import", async ({ page, context }) => {
  await page.goto("/liste");
  for (const article of ["Pain complet", "Pommes"]) {
    await page.getByLabel("Ajouter un article").fill(article);
    await page.getByLabel("Ajouter à la liste").click();
    await expect(page.getByRole("checkbox", { name: article })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByText("Pain complet")).toBeVisible();

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByLabel("Partager la liste").click();
  await expect(page.getByRole("img", { name: "Code QR du lien de la liste" })).toBeVisible();
  await page.getByRole("button", { name: "Copier le lien" }).click();
  const lien = await page.evaluate(() => navigator.clipboard.readText());
  expect(lien).toContain("/liste/importer#l=");

  // Une autre personne (autre navigateur, liste vide) ouvre le lien.
  const autre = await (await page.context().browser()!.newContext()).newPage();
  await autre.goto(lien);
  await expect(autre.getByText("2 articles à ajouter")).toBeVisible();
  await autre.getByRole("button", { name: "Ajouter à ma liste" }).click();
  await expect(autre).toHaveURL(/\/liste$/);
  await expect(autre.getByRole("checkbox", { name: "Pommes" })).toBeVisible();
});

test("l'ancienne adresse /produit?code=… mène à la fiche rendue par le serveur", async ({ page }) => {
  await page.goto(`/produit?code=${NUTELLA}`);
  await expect(page).toHaveURL(new RegExp(`/produit/${NUTELLA}$`));
  await expect(page.getByRole("heading", { name: "Nutella" })).toBeVisible();
});
