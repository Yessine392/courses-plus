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
OFF_BASE_URL=http://localhost:4100 OBF_BASE_URL=http://localhost:4100/obf PRIX_BASE_URL=http://localhost:4100/prix npm run dev
```

### Tests et vérifications

```bash
npm test             # tests unitaires (Vitest) : critères, allergènes, alternatives, normalisation OFF
npm run lint
npm run build
```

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
components/           interface
lib/off.ts            appels et normalisation Open Food Facts
lib/scanner.ts        caméra + détection (BarcodeDetector natif ou ZXing WebAssembly)
lib/preferences.ts    critères de l'utilisateur et analyse de compatibilité
lib/alternatives.ts   choix des alternatives
lib/allergenes.ts     allergènes réglementaires et surlignage
lib/nutrition.ts      repères faible / modéré / élevé
lib/db.ts             IndexedDB (historique, favoris, liste)
scripts/sw.modele.js  service worker (hors ligne), copié en public/sw.js avec une version à chaque build
tests/                tests unitaires
docs/                 conception, texte Code Commun, pistes v2, recette sur téléphone
```

## Choix techniques

- **Open Food Facts** : lecture produit en API v3 (`/api/v3/product/{code}`), recherche en API v2 (`/api/v2/search`, la v3 n'en a pas), additifs via `/api/v2/taxonomy`. Détails et champs dans [`docs/conception.md`](docs/conception.md).
- **Respect des limites d'appels** (15 lectures et 10 recherches par minute et par IP) : toutes les requêtes passent par nos routes serveur, avec un cache Next.js (`"use cache"`) et un cache CDN Vercel (`s-maxage`) de 24 h pour une fiche, 7 jours pour les additifs. Un espacement minimal sépare deux appels sortants, et il n'y a pas de recherche « à la frappe ».
- **Scan** : API native `BarcodeDetector` (Android) ; sur iPhone et Firefox, le ponyfill `barcode-detector` (ZXing-C++ en WebAssembly), chargé seulement si nécessaire et servi depuis notre propre domaine.
- **Vie privée** : pas de cookie, pas de compte, pas d'outil d'analyse, aucun journal applicatif. Les critères ne quittent jamais le téléphone (les alternatives sont triées localement). L'hébergeur peut conserver des journaux techniques temporaires, comme pour tout site web.
- **Accessibilité** : navigation clavier, lien d'évitement, notes lues en texte par les lecteurs d'écran, informations jamais portées par la seule couleur, tailles de texte en `rem`, respect de `prefers-reduced-motion`.

## Licence

Code : à définir par la communauté Code Commun (une licence libre type AGPL-3.0 ou MIT est recommandée).
Données : © les contributeurs d'Open Food Facts, licence ODbL ; images CC-BY-SA.
