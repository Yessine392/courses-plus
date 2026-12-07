# Courses + : conception

Document de conception rédigé avant le code (méthode demandée : vérifier l'API, choisir la bibliothèque de scan, proposer l'arborescence et les maquettes).

## 1. Ce que dit la documentation Open Food Facts (vérifiée en décembre 2026)

| Besoin | Point d'accès retenu | Remarques |
|---|---|---|
| Lire un produit | `GET https://world.openfoodfacts.org/api/v3/product/{code}?fields=…&lc=fr` | v3 est la version recommandée. Réponse : `status` = `success` / `failure`, `result.id` = `product_found` / `product_not_found`, `product` = champs demandés. |
| Alternatives | `GET https://search.openfoodfacts.org/search?q=categories:"…" AND countries:"en:france" AND nutriscore_grade:(a OR b …)&fields=…&sort_by=-unique_scans_n` | Search-a-licious, le moteur recommandé par OFF : depuis fin 2026, `/api/v2/search` exige un compte connecté (constaté lors de la mise en ligne). On classe localement. |
| Fiche additif | `GET /api/v2/taxonomy?tagtype=additives&tags=en:e322,…&fields=…&lc=fr,en` | Propriétés utiles : `name`, `additives_classes`, `efsa_evaluation`, `efsa_evaluation_date`, `efsa_evaluation_url`, `efsa_evaluation_overexposure_risk`, `efsa_evaluation_exposure_95th_greater_than_adi`. Les propriétés EFSA sont rangées sous la langue `en`. |

**Champs produit utilisés** : `code`, `product_name`, `product_name_fr`, `generic_name_fr`, `brands`, `quantity`, `image_front_url`, `image_front_small_url`, `nutriscore_grade`, `nova_group`, `environmental_score_grade` **et** `ecoscore_grade` (le Green-Score a été renommé `environmental_score_*` en décembre 2024, mais l'API renvoie encore souvent `ecoscore_grade` : on lit les deux), `ingredients_text_fr`, `ingredients_text`, `ingredients_analysis_tags` (vegan, végétarien, huile de palme), `additives_tags`, `allergens_tags`, `traces_tags`, `labels_tags`, `origins`, `manufacturing_places`, `categories_tags`, `categories_hierarchy`, `nutrient_levels`, `nutriments` (`*_100g`), `nutrition_data_per`, `last_modified_t`.

**Limites d'appels** : 15 lectures de produit par minute et par IP, 10 recherches par minute et par IP, et une limite globale qui renvoie un 503. Les appels passent par notre serveur, donc toutes les personnes partagent les IP de Vercel : d'où le cache (CDN 24 h + cache Next.js), un espacement minimal entre deux appels sortants, et l'absence de recherche « à la frappe ».

**Règles d'usage** : en-tête `User-Agent` personnalisé (`CoursesPlus/1.0 (Code Commun)`, une adresse de contact peut être ajoutée via la variable `OFF_CONTACT`). Lecture sans authentification. Données sous licence ODbL (base) et CC-BY-SA (photos). Les données sont fournies par des bénévoles sans garantie : l'appli le dit.

## 2. Bibliothèque de scan

- **Android (Chrome, Edge, Samsung Internet)** : API native `BarcodeDetector`, rapide et sans téléchargement.
- **iPhone (Safari) et Firefox** : `BarcodeDetector` n'existe pas. Repli sur **`barcode-detector`** (ponyfill), qui reproduit exactement la même API au-dessus de **ZXing-C++ compilé en WebAssembly** (`zxing-wasm`). Avantages par rapport à `@zxing/browser` (en mode maintenance) : un seul code pour les deux cas, lecture plus fiable des EAN abîmés, module maintenu.
- Le fichier `.wasm` (~1 Mo) est **servi par notre propre domaine** (`/zxing/zxing_reader.wasm`, copié par `scripts/copier-wasm.mjs`) et non par un CDN tiers : pas de requête vers un tiers, et il est mis en cache par le service worker pour la suite.
- Formats lus : EAN-13, EAN-8, UPC-A, UPC-E. Chaque code est validé par sa clé de contrôle avant toute requête.

## 3. Arborescence

```
courses-plus/
├─ app/
│  ├─ layout.tsx               Police Inter, thème, navigation basse, pied de page, service worker
│  ├─ page.tsx                 Écran de scan (accueil)
│  ├─ produit/page.tsx         Fiche détaillée (?code=…), lisible hors ligne depuis l'historique
│  ├─ liste/page.tsx           Liste de courses
│  ├─ historique/page.tsx      Historique + favoris + recherche
│  ├─ comparer/page.tsx        Comparaison de 2 ou 3 produits
│  ├─ criteres/page.tsx        Mes critères (allergies, régimes, additifs à éviter…)
│  ├─ a-propos/page.tsx        Mission, sources, vie privée, contribuer
│  ├─ manifest.ts              Manifeste PWA
│  └─ api/
│     ├─ produit/[code]/route.ts   Proxy + cache 24 h vers Open Food Facts
│     ├─ alternatives/route.ts     Recherche de produits mieux notés dans la catégorie
│     └─ additifs/route.ts         Fiches additifs (taxonomie OFF)
├─ components/                 Interface (scanner, carte, badges, barres, listes…)
├─ lib/
│  ├─ off.ts                   Appels et normalisation Open Food Facts
│  ├─ scanner.ts               Caméra + détection (natif ou WebAssembly)
│  ├─ preferences.ts           Critères de l'utilisateur et analyse de compatibilité
│  ├─ allergenes.ts            Allergènes réglementaires et surlignage
│  ├─ nutrition.ts             Repères faible / modéré / élevé
│  ├─ alternatives.ts          Choix des meilleures alternatives
│  ├─ resume.ts                Phrase de résumé
│  ├─ db.ts                    IndexedDB (historique, favoris, liste)
│  └─ retour.ts                Vibration et son discret
├─ public/                     sw.js, icônes, page hors ligne, wasm ZXing
└─ tests/                      Tests unitaires (Vitest)
```

## 4. Maquettes textuelles

### Écran 1 : Scan (accueil)

```
┌──────────────────────────────────┐
│ Courses +              [⚡] [⌨]  │  ← verre dépoli ; lampe ; saisie manuelle
│                                  │
│        (caméra plein écran)      │
│                                  │
│     ┌──                  ──┐     │
│     │   ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁   │     │  ← cadre animé (ligne qui respire),
│     └──                  ──┘     │    lueur aurore quand un code est lu
│   Placez le code-barres ici      │
│                                  │
│  ┌────────────────────────────┐  │
│  │ ⌂ Scan  ☰ Liste  ⟲ Histo  ⚙ │  │  ← navigation basse, gros boutons
│  └────────────────────────────┘  │
└──────────────────────────────────┘
États : caméra refusée → explication + « Réessayer » + « Saisir le code »
        pas de caméra → saisie manuelle directement
```

### Écran 2 : Carte résultat (glisse du bas, ressort)

```
┌──────────────────────────────────┐
│            ───                   │  ← poignée
│ [photo]  Pâte à tartiner         │
│          Marque · 400 g     [♡]  │
│                                  │
│  ┌ Nutri ┐ ┌ NOVA ┐ ┌ Green ┐    │
│  │   E   │ │  4   │ │   D   │    │  ← lettres/chiffres écrits en clair
│  └───────┘ └──────┘ └───────┘    │
│ « Produit ultra-transformé,      │
│   riche en sucres, contient      │
│   2 additifs. »                  │
│ ⚠ Attention : contient du lait   │  ← selon Mes critères
│                                  │
│ [ Voir la fiche ] [+ Liste] [⇄]  │
└──────────────────────────────────┘
Produit inconnu → « Ce produit n'est pas encore dans la base commune » + « L'ajouter sur Open Food Facts »
```

### Écran 3 : Fiche détaillée

```
┌──────────────────────────────────┐
│ ←  Fiche produit           ♡  ⇄ │
│ [photo grand]  Nom, marque, qté  │
│ Nutri E · NOVA 4 · Green D       │
│ ✓ Compatible avec vos critères   │
│──── Meilleures alternatives ─────│
│ [img] Produit X   Nutri B NOVA 3 │
│──── Ingrédients ─────────────────│
│ sucre, huile de palme, NOISETTES │  ← allergènes surlignés + soulignés
│ Peut contenir : lait, soja       │
│──── Additifs (2) ────────────────│
│ E322 Lécithines · émulsifiant  ›│  ← dépliable : fonction, évaluation EFSA, source
│──── Nutrition pour 100 g ────────│
│ Sucres  56 g  ███████████ Élevé  │
│ Sel   0,1 g  █          Faible  │
│──── Labels · Origine ────────────│
│ Source : Open Food Facts, mis à  │
│ jour le 12/10/2026. L'étiquette  │
│ du produit fait foi.             │
└──────────────────────────────────┘
```

### Écran 4 : Liste de courses

```
┌──────────────────────────────────┐
│ Ma liste              3 / 7 ✓    │
│ ┌──────────────────────────┐ [+]│  ← ajout d'un article libre
│ │ Ajouter un article…      │    │
│ └──────────────────────────┘    │
│ ○ Pain complet                   │
│ ○ [img] Yaourt nature · Nutri A  │  ← article venant d'un scan
│ ● ̶L̶a̶i̶t̶ ̶d̶e̶m̶i̶-̶é̶c̶r̶é̶m̶é̶                │  ← coché, descend en bas
│                                  │
│ [ Retirer les articles cochés ]  │
│ Fonctionne sans réseau.          │
└──────────────────────────────────┘
```
