import { expect, test } from "@playwright/test";

test("péremption : noter une date après un scan, alerte, idées, puis « Fini »", async ({ page }) => {
  await page.goto("/produit/3017624010701");
  await page.getByRole("button", { name: "Date de péremption" }).click();
  const fenetre = page.getByRole("dialog", { name: "Date de péremption" });
  // Pâte à tartiner : épicerie, donc « de préférence avant » proposé par défaut.
  await expect(fenetre.getByRole("radio", { name: /De préférence avant/ })).toBeChecked();
  await fenetre.getByRole("button", { name: "Demain" }).click();
  await fenetre.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("dialog", { name: "C'est noté" })).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();

  // Pastille sur l'onglet Placard (produit à finir demain).
  await expect(page.getByRole("link", { name: /Placard.*1 produit à finir vite/ })).toBeVisible();

  await page.goto("/placard");
  const vite = page.getByRole("region", { name: /À finir vite/ });
  await expect(vite.getByText("Nutella")).toBeVisible();
  await expect(vite.getByText("demain")).toBeVisible();
  await vite.getByRole("button", { name: "Idées pour le finir" }).click();
  await expect(vite.getByText(/Astuce|Omelette|Crêpes|Gâteau|Quiche/).first()).toBeVisible();

  // Rappels d'agenda : un fichier .ics valide.
  const [telechargement] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Ajouter les rappels à mon agenda/ }).click()]);
  expect(telechargement.suggestedFilename()).toMatch(/\.ics$/);
  const contenu = await (await telechargement.createReadStream()).toArray();
  expect(Buffer.concat(contenu).toString()).toContain("SUMMARY:Finir : Nutella");

  await vite.getByRole("button", { name: "Nutella : fini" }).click();
  await expect(page.getByText("Ce mois-ci : 1 produit fini à temps")).toBeVisible();
});

test("péremption : reste fait maison ajouté à la main, avec des idées adaptées", async ({ page }) => {
  await page.goto("/placard");
  await page.getByRole("button", { name: "Ajouter à la main" }).click();
  const fenetre = page.getByRole("dialog", { name: "Date de péremption" });
  await fenetre.getByLabel("Produit").fill("Restes de poulet");
  await fenetre.getByRole("button", { name: "Demain" }).click();
  await fenetre.getByRole("button", { name: "Enregistrer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Idées pour le finir" }).click();
  await expect(page.getByText("Wraps ou fajitas")).toBeVisible();
});

test("ranger ses courses : scan à la chaîne, la date est demandée après chaque produit", async ({ page }) => {
  await page.goto("/placard");
  await page.getByRole("link", { name: "Ranger mes courses" }).click();
  await expect(page).toHaveURL(/\/\?rangement$/);
  // Pas de caméra dans le navigateur de test : saisie du code à la main.
  await page.getByRole("button", { name: "Saisir le code", exact: true }).click();
  await page.getByPlaceholder("0000000000000").fill("3017624010701");
  await page.getByRole("button", { name: "Rechercher" }).click();

  const fenetre = page.getByRole("dialog", { name: "Date de péremption" });
  await expect(fenetre.getByText("Nutella")).toBeVisible();
  await fenetre.getByRole("button", { name: "+1 semaine" }).click();
  await fenetre.getByRole("button", { name: "Enregistrer" }).click();
  await page.getByRole("button", { name: "Scanner le produit suivant" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("link", { name: "Terminer (1 rangé)" }).click();
  await expect(page).toHaveURL(/\/placard$/);
  await expect(page.getByRole("region", { name: /Cette semaine/ }).getByText("Nutella")).toBeVisible();
});
