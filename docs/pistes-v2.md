# Courses + : pistes pour une version 2

1. **Cosmétiques avec Open Beauty Facts.** Même fonctionnement que l'alimentaire (`world.openbeautyfacts.org`, même API) : ingrédients, allergènes cosmétiques (parfums réglementaires), ingrédients à éviter selon les critères. Détection automatique : si le code est inconnu dans Open Food Facts, on interroge Open Beauty Facts.
2. **Contribution photo depuis l'appli.** Pour un produit inconnu ou incomplet, prendre les photos (face avant, ingrédients, nutrition) et les envoyer à Open Food Facts via l'API d'écriture (v3.3, envoi d'images). Nécessite un compte OFF ou un compte d'application dédié ; file d'attente hors ligne et nouvelles tentatives, comme le recommande la documentation.
3. **Prix collaboratifs avec Open Prices.** Afficher le prix relevé par la communauté dans les magasins proches, et permettre d'ajouter un prix en photographiant l'étiquette du rayon. Garder la localisation facultative et approximative.
4. **Scan d'un ticket de caisse.** Reconnaître les lignes du ticket (OCR sur le téléphone) pour ajouter d'un coup les produits à l'historique, faire un bilan du panier (répartition Nutri-Score / NOVA) et, avec l'accord de la personne, contribuer des prix à Open Prices.
5. **Fiche produit rendue côté serveur.** Rendre la fiche sur le serveur (avec repli hors ligne sur l'historique) pour afficher le contenu encore plus vite sur les téléphones modestes et dépasser 95 en performance Lighthouse sur cette page.
6. **Bilan du panier et de la liste.** Score moyen de la liste de courses et suggestions de remplacement, toujours sur le téléphone.
7. **Traductions** (anglais, arabe, espagnol…) : les données Open Food Facts existent déjà dans de nombreuses langues.
8. **Partage de la liste de courses** entre membres d'un foyer, sans compte (lien chiffré de bout en bout ou export/import).
