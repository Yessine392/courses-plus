# Courses +

**Scanner un produit et comprendre en 3 secondes ce qu'il contient.**
Nutri-Score, degré de transformation (NOVA), Green-Score, additifs, allergènes, et de meilleures alternatives dans le même rayon.
Gratuit, sans compte, sans publicité, sans traqueur. Une application de la communauté **Code Commun**.

Données : [Open Food Facts](https://world.openfoodfacts.org) (base sous licence ODbL, photos sous CC-BY-SA).

## Fonctions (v1)

- Scan instantané (caméra prête à l'ouverture), saisie manuelle, vibration et son discret, lampe torche quand le téléphone le permet.
- Carte résultat : photo, nom, Nutri-Score, NOVA, Green-Score et une phrase de résumé.
- Fiche détaillée : ingrédients avec allergènes surlignés, additifs dépliables (fonction, évaluation EFSA, source), nutrition en barres faible / modéré / élevé, labels, origine, source et date des données.
- Mes critères : allergies, sans gluten, végétarien, végan, huile de palme, additifs à éviter, NOVA 4. Verdict « Compatible » ou « Attention : contient du lait ». Stocké uniquement sur le téléphone.
- Meilleures alternatives : 3 produits mieux notés de la même catégorie, choisis sur le téléphone selon vos critères.
- Historique, favoris (avec recherche) et liste de courses en IndexedDB, consultables hors ligne.
- Comparaison de 2 ou 3 produits côte à côte.
- Produit inconnu : lien pour l'ajouter sur Open Food Facts.
- PWA installable (manifeste, icônes, service worker, page hors ligne).

## Nouveautés (v2)

- **Cosmétiques** : un code inconnu d'Open Food Facts est cherché dans Open Beauty Facts. Fiche adaptée, avec les 26 parfums allergisants à déclaration obligatoire repérés dans les ingrédients, et un critère « Signaler les parfums allergisants ».
- **Prix relevés par la communauté** (Open Prices, lecture seule) : prix habituel et derniers relevés, sans compte ni position demandée.
- **Bilan de la liste** : répartition Nutri-Score et NOVA des produits scannés, et produits à remplacer avec un lien vers leurs alternatives.
- **Partage de la liste** par lien ou code QR, sans serveur : la liste est dans la partie `#` du lien, que le navigateur n'envoie jamais.
- **Fiche produit sur `/produit/{code}`**, rendue par le serveur et gardée en cache comme une page statique. `/produit?code=…` reste la version hors ligne (lecture de l'historique).
- **Plus rapide** : écran de scan allégé (panneaux et animations chargés à la demande), moteur de détection non téléchargé sans caméra.
- **Plus robuste** : limiteur d'appels vers Open Food Facts (pause d'une minute après un refus), service worker versionné à chaque déploiement.
- **Dates de péremption (« Placard »)** : après un scan, « Date de péremption » (DLC ou DDM, raccourcis +3 jours, +1 semaine…), ou ajout à la main pour les restes. Produits triés par urgence, conseils différents pour une DLC et une DDM dépassées, idées pour finir chaque produit (choisies sur le téléphone selon sa catégorie ou son nom), bilan anti-gaspi du mois.
- **Alertes sans serveur** : pastille sur l'icône et notification du jour à l'ouverture de l'appli ; vérification en arrière-plan sur Android quand l'appli est installée (synchronisation périodique du service worker) ; rappels à ajouter à l'agenda (fichier .ics) qui fonctionnent partout, iPhone compris.
- **Trois langues : français, anglais, arabe** (affichage de droite à gauche). L'appli suit la langue du téléphone ; on peut la changer dans « Mes critères », le choix reste sur le téléphone. Le texte français sert de clé (`t("…")`, `lib/i18n.ts`) ; les dictionnaires `lib/i18n/en.ts` et `lib/i18n/ar.ts` ne sont chargés que si besoin. Un test vérifie que chaque texte du code est traduit. Les fiches Open Food Facts restent dans la langue où elles ont été saisies.
- **Ranger ses courses** : depuis le Placard, « Ranger mes courses » ouvre le scanner en mode rangement ; après chaque produit, la fenêtre de date s'ouvre directement, puis on scanne le suivant.
- **Fiches dans votre langue** quand la communauté Open Food Facts a saisi le nom ou les ingrédients en anglais ou en arabe.
- **Cocher en scannant** : en magasin, scanner un produit de la liste le coche (même code-barres) ou propose de cocher l'article écrit à la main qui lui correspond (« lait », « pâtes »…).
- **Sauvegarde dans un fichier** (« Mes critères » › « Mes données ») : historique, favoris, liste, placard et critères, à rouvrir sur un nouveau téléphone. La restauration ajoute sans rien effacer ; aucun serveur.
- **Vérification automatique** à chaque pull request : lint, tests unitaires, build, tests de bout en bout (Playwright) et Lighthouse CI.

## Lancer en local

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install          # copie aussi le moteur de scan WebAssembly dans public/zxing/
npm run dev          # http://localhost:3000
```

La caméra n'est autorisée par les navigateurs qu'en **https** ou sur `localhost`. Pour tester sur un téléphone pendant le développement, utilisez un tunnel https (par exemple `npx localtunnel --port 3000` ou `cloudflared tunnel --url http://localhost:3000`) ou, plus simple, un déploiement de prévisualisation Vercel.

### Tester sans réseau vers Open Food Facts

Un faux serveur Open Food Facts est fourni (produit connu : `3017624010701`, tout autre code est « inconnu ») :

```bash
node scripts/faux-off.mjs
OFF_BASE_URL=http://localhost:4100 OFF_SEARCH_URL=http://localhost:4100 OBF_BASE_URL=http://localhost:4100/obf PRIX_BASE_URL=http://localhost:4100/prix npm run dev
```

### Tests et vérifications

```bash
npm test             # tests unitaires (Vitest) : critères, allergènes, alternatives, normalisation OFF, partage, prix…
npm run lint
npm run build
npm run e2e          # tests de bout en bout (Playwright) sur l'appli construite, avec le faux Open Food Facts
npx @lhci/cli autorun   # Lighthouse sur les pages principales (configuration : lighthouserc.cjs)
```

Les mêmes vérifications tournent sur GitHub à chaque pull request (`.github/workflows/verification.yml`).

## Déployer sur Vercel

1. Importez le dépôt GitHub dans Vercel (« Add New… → Project »). Le framework Next.js est détecté tout seul.
2. Variable d'environnement facultative : `OFF_CONTACT` = une adresse de contact du projet, ajoutée au `User-Agent` envoyé à Open Food Facts (c'est ce que demande leur documentation : `AppName/Version (contact)`).
3. Déployez. L'adresse `https://…vercel.app` sert la caméra en https : l'appli est utilisable et installable tout de suite.

Aucune base de données, aucun service tiers à configurer.

## Structure

```
app/                  pages (scan, produit, liste, historique, comparer, critères, à propos), manifeste
app/api/produit/      proxy Open Food Facts avec cache 24 h
app/api/alternatives/ recherche de produits mieux notés dans la catégorie
app/api/additifs/     fiches additifs (taxonomie Open Food Facts)
app/api/prix/         prix relevés (Open Prices), cache 6 h
app/produit/[code]/   fiche rendue par le serveur et mise en cache
app/liste/importer/   import d'une liste partagée
components/           interface
lib/off.ts            appels et normalisation Open Food Facts
lib/scanner.ts        caméra + détection (BarcodeDetector natif ou ZXing WebAssembly)
lib/preferences.ts    critères de l'utilisateur et analyse de compatibilité
lib/alternatives.ts   choix des alternatives
lib/allergenes.ts     allergènes réglementaires et surlignage
lib/nutrition.ts      repères faible / modéré / élevé
lib/db.ts             IndexedDB (historique, favoris, liste)
lib/limiteur.ts       limiteur d'appels vers Open Food Facts
lib/cosmetiques.ts    parfums allergisants (cosmétiques)
lib/bilan.ts          bilan de la liste
lib/partage.ts        encodage de la liste dans un lien
lib/peremption.ts     dates de péremption : urgences, conseils DLC/DDM, alertes, fichier agenda
lib/restes.ts         idées pour finir les restes
lib/alertes.ts        notifications, pastille de l'icône, synchronisation périodique
scripts/sw.modele.js  service worker (hors ligne), copié en public/sw.js avec une version à chaque build
tests/                tests unitaires
e2e/                  tests de bout en bout (Playwright)
docs/                 conception, texte Code Commun, pistes v2, recette sur téléphone
```

## Choix techniques

- **Open Food Facts** : lecture produit en API v3 (`/api/v3/product/{code}`), recherche via Search-a-licious (`search.openfoodfacts.org`), car `/api/v2/search` est désormais réservé aux comptes connectés, additifs via `/api/v2/taxonomy`. Détails et champs dans [`docs/conception.md`](docs/conception.md).
- **Respect des limites d'appels** (15 lectures et 10 recherches par minute et par IP) : toutes les requêtes passent par nos routes serveur, avec un cache Next.js (`"use cache"`) et un cache CDN Vercel (`s-maxage`) de 24 h pour une fiche, 7 jours pour les additifs. Un espacement minimal sépare deux appels sortants, et il n'y a pas de recherche « à la frappe ».
- **Scan** : API native `BarcodeDetector` (Android) ; sur iPhone et Firefox, le ponyfill `barcode-detector` (ZXing-C++ en WebAssembly), chargé seulement si nécessaire et servi depuis notre propre domaine.
- **Vie privée** : pas de cookie, pas de compte, pas d'outil d'analyse, aucun journal applicatif. Les critères ne quittent jamais le téléphone (les alternatives sont triées localement). L'hébergeur peut conserver des journaux techniques temporaires, comme pour tout site web.
- **Accessibilité** : navigation clavier, lien d'évitement, notes lues en texte par les lecteurs d'écran, informations jamais portées par la seule couleur, tailles de texte en `rem`, respect de `prefers-reduced-motion`.

## Licence

Code : à définir par la communauté Code Commun (une licence libre type AGPL-3.0 ou MIT est recommandée).
Données : © les contributeurs d'Open Food Facts, licence ODbL ; images CC-BY-SA.
