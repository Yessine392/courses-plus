/*
 * Service worker de Courses + (modèle : public/sw.js est généré au build).
 * - Pages : réseau d'abord, copie en cache en repli (hors ligne).
 * - Fichiers statiques de Next.js, polices, moteur ZXing : cache d'abord (immuables).
 * - Photos Open Food Facts / Open Beauty Facts : cache d'abord, 150 images au plus.
 * - API : jamais mise en cache ici (l'historique local sert de copie hors ligne).
 */
// Remplacé à chaque build par scripts/generer-sw.mjs : un nouveau déploiement
// crée de nouveaux caches et efface les anciens (fichiers périmés compris).
const VERSION = "__VERSION__";
const CACHE_PAGES = `pages-${VERSION}`;
const CACHE_STATIQUE = `statique-${VERSION}`;
const CACHE_IMAGES = `images-${VERSION}`;
const PAGES = ["/", "/liste", "/liste/importer", "/historique", "/criteres", "/comparer", "/produit", "/a-propos", "/hors-ligne.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_PAGES);
      await Promise.all(PAGES.map((p) => cache.add(new Request(p, { cache: "reload" })).catch(() => undefined)));
      const statique = await caches.open(CACHE_STATIQUE);
      await statique.addAll(["/zxing/zxing_reader.wasm", "/icones/icone-192.png", "/manifest.webmanifest"]).catch(() => undefined);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const gardes = [CACHE_PAGES, CACHE_STATIQUE, CACHE_IMAGES];
      for (const cle of await caches.keys()) if (!gardes.includes(cle)) await caches.delete(cle);
      await self.clients.claim();
    })(),
  );
});

/** Garde au plus `max` entrées (les plus anciennes partent d'abord ; le moteur de scan est toujours gardé). */
async function limiter(nomCache, max) {
  const cache = await caches.open(nomCache);
  const cles = (await cache.keys()).filter((r) => !new URL(r.url).pathname.startsWith("/zxing/"));
  for (const cle of cles.slice(0, Math.max(0, cles.length - max))) await cache.delete(cle);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Photos des produits (Open Food Facts)
  if (url.hostname === "images.openfoodfacts.org" || url.hostname === "images.openbeautyfacts.org") {
    e.respondWith(
      caches.open(CACHE_IMAGES).then(async (cache) => {
        const trouve = await cache.match(req);
        if (trouve) return trouve;
        try {
          const rep = await fetch(req);
          cache.put(req, rep.clone()).then(() => limiter(CACHE_IMAGES, 150));
          return rep;
        } catch {
          return Response.error();
        }
      }),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // données : gérées par l'appli

  // Fichiers immuables
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/zxing/") || url.pathname.startsWith("/icones/")) {
    e.respondWith(
      caches.open(CACHE_STATIQUE).then(async (cache) => {
        const trouve = await cache.match(req);
        if (trouve) return trouve;
        const rep = await fetch(req);
        if (rep.ok) cache.put(req, rep.clone()).then(() => limiter(CACHE_STATIQUE, 250));
        return rep;
      }),
    );
    return;
  }

  // Navigations (pages HTML) et données de navigation de Next.js (RSC)
  const estPage = req.mode === "navigate";
  const estRsc = req.headers.get("RSC") === "1";
  if (estPage || estRsc) {
    // On ignore la requête (?code=…) : une seule copie par page, valable pour tous les produits.
    const cle = estPage ? new Request(url.origin + url.pathname) : req;
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_PAGES);
        try {
          const rep = await fetch(req);
          if (rep.ok && estPage) cache.put(cle, rep.clone());
          return rep;
        } catch {
          if (estRsc) return Response.error(); // Next.js bascule alors sur une navigation classique
          const copie = await cache.match(cle);
          if (copie) return copie;
          // Fiche jamais ouverte en ligne : la version « téléphone » la lit dans l'historique.
          const fiche = url.pathname.match(/^\/produit\/(\d{6,14})$/);
          if (fiche) return Response.redirect(`/produit?code=${fiche[1]}`, 302);
          return (await cache.match("/hors-ligne.html")) ?? Response.error();
        }
      })(),
    );
  }
});
