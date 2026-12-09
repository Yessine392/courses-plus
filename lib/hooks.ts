"use client";
/**
 * Petits hooks partagés : critères, connexion réseau, données locales.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { jourLocal } from "./peremption";
import { chargerCriteres, CRITERES_PAR_DEFAUT, type Criteres } from "./preferences";

/* Critères (localStorage) ------------------------------------------ */

let instantane: Criteres | null = null;
function abonnerCriteres(cb: () => void) {
  const maj = () => {
    instantane = null;
    cb();
  };
  window.addEventListener("coursesplus:criteres", maj);
  window.addEventListener("storage", maj);
  return () => {
    window.removeEventListener("coursesplus:criteres", maj);
    window.removeEventListener("storage", maj);
  };
}
function lireInstantane() {
  if (!instantane) instantane = chargerCriteres();
  return instantane;
}

export function useCriteres(): Criteres {
  return useSyncExternalStore(abonnerCriteres, lireInstantane, () => CRITERES_PAR_DEFAUT);
}

/* Connexion -------------------------------------------------------- */

function abonnerReseau(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useEnLigne(): boolean {
  return useSyncExternalStore(abonnerReseau, () => navigator.onLine, () => true);
}

/* Données locales (IndexedDB) -------------------------------------- */

/** Charge une donnée locale et la recharge quand l'historique, les favoris ou la liste changent. */
export function useDonneesLocales<T>(lire: () => Promise<T>, initial: T): { donnees: T; pret: boolean } {
  const [etat, setEtat] = useState<{ donnees: T; pret: boolean }>({ donnees: initial, pret: false });
  const recharger = useCallback(() => {
    lire()
      .then((donnees) => setEtat({ donnees, pret: true }))
      .catch(() => setEtat((e) => ({ ...e, pret: true })));
  }, [lire]);
  useEffect(() => {
    recharger();
    window.addEventListener("coursesplus:donnees", recharger);
    return () => window.removeEventListener("coursesplus:donnees", recharger);
  }, [recharger]);
  return etat;
}

/* Date du jour ------------------------------------------------------- */

const sansAbonnement = () => () => {};

/** Jour local (AAAA-MM-JJ) dans le navigateur ; `null` pendant la préparation de la page sur le serveur. */
export function useAujourdhui(): string | null {
  return useSyncExternalStore(sansAbonnement, () => jourLocal(), () => null);
}
