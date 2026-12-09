"use client";
/**
 * Alertes de péremption, sans serveur ni compte.
 *
 * - À chaque ouverture de l'appli : pastille sur l'icône (si le téléphone le
 *   permet) et, si les notifications sont autorisées, une notification par jour.
 * - Appli installée sur Android : le service worker vérifie aussi en arrière-plan
 *   (« synchronisation périodique »), même si l'appli n'est pas ouverte.
 * - Partout (iPhone compris) : rappels à ajouter à l'agenda du téléphone (.ics).
 */
import { enregistrerReglagesAlertes, lirePlacard, lireReglagesAlertes } from "./db";
import { tFr, type Traducteur } from "./i18n";
import { aSignaler, jourLocal, texteAlerte } from "./peremption";

type NavigateurBadge = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
type InscriptionPeriodique = ServiceWorkerRegistration & {
  periodicSync?: { register(tag: string, o: { minInterval: number }): Promise<void>; unregister(tag: string): Promise<void> };
};

export const notificationsPossibles = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;

/** Vérifie le placard : pastille de l'icône et notification du jour. Renvoie le nombre de produits à finir. */
export async function verifierPlacard(t: Traducteur = tFr): Promise<number> {
  const [placard, reglages] = await Promise.all([lirePlacard(), lireReglagesAlertes()]);
  const aujourdhui = jourLocal();
  const urgents = aSignaler(placard, aujourdhui, reglages.delai);

  const nav = navigator as NavigateurBadge;
  try {
    if (urgents.length) await nav.setAppBadge?.(urgents.length);
    else await nav.clearAppBadge?.();
  } catch {
    /* pastille non prise en charge */
  }

  const texte = texteAlerte(urgents, aujourdhui, t);
  if (texte && notificationsPossibles() && Notification.permission === "granted" && reglages.derniereAlerte !== aujourdhui) {
    const inscription = await navigator.serviceWorker.getRegistration();
    if (inscription) {
      await inscription.showNotification(texte.titre, {
        body: texte.corps,
        tag: "peremption",
        icon: "/icones/icone-192.png",
        badge: "/icones/icone-192.png",
        data: { url: "/placard" },
      });
      await enregistrerReglagesAlertes({ ...reglages, derniereAlerte: aujourdhui });
    }
  }
  return urgents.length;
}

/** Demande l'autorisation des notifications et active la vérification en arrière-plan quand c'est possible. */
export async function activerNotifications(): Promise<{ autorisees: boolean; arrierePlan: boolean }> {
  if (!notificationsPossibles()) return { autorisees: false, arrierePlan: false };
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { autorisees: false, arrierePlan: false };
  let arrierePlan = false;
  try {
    const inscription = (await navigator.serviceWorker.ready) as InscriptionPeriodique;
    const etat = await navigator.permissions.query({ name: "periodic-background-sync" as PermissionName });
    if (inscription.periodicSync && etat.state === "granted") {
      await inscription.periodicSync.register("peremption", { minInterval: 12 * 3600 * 1000 });
      arrierePlan = true;
    }
  } catch {
    /* non pris en charge (iPhone, Firefox, appli non installée) */
  }
  return { autorisees: true, arrierePlan };
}

/** Télécharge un fichier .ics (rappels d'agenda). */
export function telechargerIcs(contenu: string, nom = "courses-plus-rappels.ics") {
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
