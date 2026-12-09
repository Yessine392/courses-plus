"use client";
/**
 * Langue de l'interface : choix enregistré sur ce téléphone (localStorage), sinon langue du téléphone.
 * Le français est inclus dans l'appli ; l'anglais et l'arabe sont chargés à la demande.
 * Côté serveur (et pendant l'hydratation), tout est rendu en français.
 */
import { useMemo, useSyncExternalStore } from "react";
import { creerTraducteur, estLangue, LANGUES, tFr, type Dico, type Langue, type Traducteur } from "./i18n";

const CLE = "coursesplus:langue";
const dicos: Partial<Record<Langue, Dico>> = {};
let active: Langue = "fr";
let initialise = false;
const abonnes = new Set<() => void>();

/** Choix explicite enregistré, ou null pour « langue du téléphone ». */
export function lireChoixLangue(): Langue | null {
  try {
    const v = localStorage.getItem(CLE);
    return estLangue(v) ? v : null;
  } catch {
    return null;
  }
}

export function langueDuTelephone(): Langue {
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.slice(0, 2).toLowerCase();
    if (estLangue(code)) return code;
  }
  return "fr";
}

async function chargerDico(l: Langue): Promise<Dico | undefined> {
  if (l === "fr") return undefined;
  if (!dicos[l]) dicos[l] = (l === "en" ? await import("./i18n/en") : await import("./i18n/ar")).default;
  return dicos[l];
}

function appliquerDocument(l: Langue) {
  const info = LANGUES.find((x) => x.code === l)!;
  document.documentElement.lang = l;
  document.documentElement.dir = info.dir;
}

/** Retient la langue pour les notifications envoyées par le service worker. */
function retenirPourNotifications(l: Langue) {
  import("./db").then((m) => m.enregistrerLangue(l)).catch(() => undefined);
}

async function activer(l: Langue) {
  try {
    await chargerDico(l);
  } catch {
    l = "fr"; // dictionnaire indisponible (hors ligne et jamais chargé) : on reste en français
  }
  active = l;
  traducteurs.delete(l);
  appliquerDocument(l);
  retenirPourNotifications(l);
  abonnes.forEach((cb) => cb());
}

function abonner(cb: () => void) {
  abonnes.add(cb);
  if (!initialise) {
    initialise = true;
    const voulue = lireChoixLangue() ?? langueDuTelephone();
    if (voulue !== "fr") void activer(voulue);
    window.addEventListener("storage", (e) => {
      if (e.key === CLE) void activer(lireChoixLangue() ?? langueDuTelephone());
    });
  }
  return () => abonnes.delete(cb);
}

/** Enregistre le choix (null = suivre le téléphone) et l'applique tout de suite. */
export function choisirLangue(l: Langue | null) {
  try {
    if (l) localStorage.setItem(CLE, l);
    else localStorage.removeItem(CLE);
  } catch {
    /* stockage indisponible : le choix vaut pour cette visite */
  }
  void activer(l ?? langueDuTelephone());
}

export function useLangue(): Langue {
  return useSyncExternalStore(abonner, () => active, () => "fr");
}

const traducteurs = new Map<Langue, Traducteur>();
function traducteur(l: Langue): Traducteur {
  if (l === "fr") return tFr;
  let t = traducteurs.get(l);
  if (!t) traducteurs.set(l, (t = creerTraducteur(l, dicos[l])));
  return t;
}

/** Fonction de traduction de la langue active. */
export function useT(): Traducteur {
  const l = useLangue();
  return useMemo(() => traducteur(l), [l]);
}
