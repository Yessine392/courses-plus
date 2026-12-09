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
const PAGES = ["/", "/liste", "/liste/importer", "/placard", "/historique", "/criteres", "/comparer", "/produit", "/a-propos", "/hors-ligne.html"];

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

/* ------------------------------------------------------------------ */
/* Alertes de péremption en arrière-plan (Android, appli installée)     */
/* Même règle que lib/peremption.ts : produits actifs dont la date est  */
/* dans le délai choisi. Les données restent sur le téléphone.          */
/* ------------------------------------------------------------------ */

function jourLocal(d = new Date()) {
  const deux = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

function joursRestants(date, aujourdhui) {
  const vers = (s) => {
    const [a, m, j] = s.split("-").map(Number);
    return Date.UTC(a, m - 1, j);
  };
  return Math.round((vers(date) - vers(aujourdhui)) / 86400000);
}

/** Ouvre la base de l'appli sans jamais la créer (si l'appli ne l'a pas encore créée, on ne fait rien). */
function ouvrirBase() {
  return new Promise((ok, ko) => {
    const req = indexedDB.open("coursesplus");
    req.onupgradeneeded = () => req.transaction.abort();
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
}

const lireTout = (db, nom) =>
  new Promise((ok, ko) => {
    const r = db.transaction(nom).objectStore(nom).getAll();
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });

const lireCle = (db, nom, cle) =>
  new Promise((ok, ko) => {
    const r = db.transaction(nom).objectStore(nom).get(cle);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });

const ecrireCle = (db, nom, valeur, cle) =>
  new Promise((ok, ko) => {
    const t = db.transaction(nom, "readwrite");
    t.objectStore(nom).put(valeur, cle);
    t.oncomplete = () => ok();
    t.onerror = () => ko(t.error);
  });

const TEXTES_ALERTE = {
  fr: {
    aujourdhui: "aujourd'hui",
    demain: "demain",
    dans: (n) => `dans ${n} jours`,
    depassee: "date dépassée",
    plusieurs: (n) => `${n} produits à finir bientôt`,
    ouvrir: "Ouvrez Courses + pour des idées pour le finir.",
  },
  en: {
    aujourdhui: "today",
    demain: "tomorrow",
    dans: (n) => `in ${n} days`,
    depassee: "date passed",
    plusieurs: (n) => `${n} products to use up soon`,
    ouvrir: "Open Courses + for ideas to use it up.",
  },
  ar: {
    aujourdhui: "اليوم",
    demain: "غدًا",
    dans: (n) => `بعد ${n} أيام`,
    depassee: "انتهى التاريخ",
    plusieurs: (n) => `منتجات يجب إنهاؤها قريبًا: ${n}`,
    ouvrir: "افتح Courses + لأفكار تساعدك على إنهائه.",
  },
};

async function alerterPeremption() {
  let db;
  try {
    db = await ouvrirBase();
  } catch {
    return;
  }
  if (!db.objectStoreNames.contains("placard")) return db.close();
  const reglages = { delai: 2, ...((await lireCle(db, "reglages", "alertes")) || {}) };
  const aujourdhui = jourLocal();
  const urgents = (await lireTout(db, "placard"))
    .filter((e) => e.etat === "actif" && joursRestants(e.date, aujourdhui) <= reglages.delai)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (self.navigator.setAppBadge) {
    if (urgents.length) self.navigator.setAppBadge(urgents.length).catch(() => undefined);
    else self.navigator.clearAppBadge?.().catch(() => undefined);
  }
  if (urgents.length && reglages.derniereAlerte !== aujourdhui) {
    // Langue choisie dans l'appli (enregistrée par la page), français par défaut.
    const txt = TEXTES_ALERTE[(await lireCle(db, "reglages", "langue").catch(() => null)) || "fr"] || TEXTES_ALERTE.fr;
    const echeance = (e) => {
      const n = joursRestants(e.date, aujourdhui);
      return n === 0 ? txt.aujourdhui : n === 1 ? txt.demain : n > 1 ? txt.dans(n) : txt.depassee;
    };
    const titre = urgents.length === 1 ? `${urgents[0].libelle} : ${echeance(urgents[0])}` : txt.plusieurs(urgents.length);
    const corps =
      urgents.length === 1
        ? txt.ouvrir
        : urgents.slice(0, 4).map((e) => `${e.libelle} (${echeance(e)})`).join(", ") + (urgents.length > 4 ? "…" : "");
    await self.registration.showNotification(titre, {
      body: corps,
      tag: "peremption",
      icon: "/icones/icone-192.png",
      badge: "/icones/icone-192.png",
      data: { url: "/placard" },
    });
    await ecrireCle(db, "reglages", { ...reglages, derniereAlerte: aujourdhui }, "alertes");
  }
  db.close();
}

self.addEventListener("periodicsync", (e) => {
  if (e.tag === "peremption") e.waitUntil(alerterPeremption());
});

// Toucher la notification ouvre (ou ramène au premier plan) la page du placard.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const cible = new URL(e.notification.data?.url || "/placard", self.location.origin).href;
  e.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const f of fenetres) {
        if ("focus" in f) {
          await f.focus();
          if ("navigate" in f) await f.navigate(cible).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(cible);
    })(),
  );
});
