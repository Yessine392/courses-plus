/**
 * Appels du navigateur vers nos routes serveur, avec repli hors ligne
 * sur les fiches déjà consultées (historique local).
 */
import { produitLocal } from "./db";
import type { Candidat, FicheAdditif, Produit, ReponseProduit } from "./types";

export type EtatChargement =
  | { etat: "trouve"; produit: Produit; depuisCache: boolean }
  | { etat: "inconnu"; code: string }
  | { etat: "hors-ligne"; code: string }
  | { etat: "indisponible"; code: string; message: string };

declare global {
  interface Window {
    __prechargement?: { code: string; reponse: Promise<ReponseProduit> };
  }
}

/** Utilise la requête lancée en avance par la page (si elle concerne ce code), sinon interroge le serveur. */
async function lireReponse(code: string): Promise<ReponseProduit> {
  const pre = typeof window !== "undefined" ? window.__prechargement : undefined;
  if (pre?.code === code) {
    window.__prechargement = undefined;
    try {
      return await pre.reponse;
    } catch {
      /* on retente normalement ci-dessous */
    }
  }
  const rep = await fetch(`/api/produit/${code}`, { signal: AbortSignal.timeout(12000) });
  return (await rep.json()) as ReponseProduit;
}

export async function chargerProduit(code: string): Promise<EtatChargement> {
  const horsLigne = typeof navigator !== "undefined" && navigator.onLine === false;
  if (!horsLigne) {
    try {
      const json = await lireReponse(code);
      if (json.statut === "trouve") return { etat: "trouve", produit: json.produit, depuisCache: false };
      if (json.statut === "inconnu") return { etat: "inconnu", code };
      const local = await produitLocal(code).catch(() => undefined);
      if (local) return { etat: "trouve", produit: local, depuisCache: true };
      return { etat: "indisponible", code, message: json.message };
    } catch {
      /* réseau coupé ou trop lent : on tente le stockage local */
    }
  }
  const local = await produitLocal(code).catch(() => undefined);
  if (local) return { etat: "trouve", produit: local, depuisCache: true };
  return horsLigne
    ? { etat: "hors-ligne", code }
    : { etat: "indisponible", code, message: "Impossible de joindre le serveur." };
}

export async function chargerAlternatives(p: Produit): Promise<Candidat[]> {
  const params = new URLSearchParams({
    code: p.code,
    categories: p.categories.filter((c) => c.startsWith("en:")).slice(-2).join(","),
    nutri: p.nutriScore ?? "",
    nova: p.nova ? String(p.nova) : "",
  });
  const rep = await fetch(`/api/alternatives?${params}`);
  if (!rep.ok) throw new Error("alternatives indisponibles");
  return ((await rep.json()) as { candidats: Candidat[] }).candidats;
}

export async function chargerAdditifs(tags: string[]): Promise<FicheAdditif[]> {
  if (tags.length === 0) return [];
  const rep = await fetch(`/api/additifs?tags=${encodeURIComponent([...tags].sort().join(","))}`);
  if (!rep.ok) throw new Error("additifs indisponibles");
  return ((await rep.json()) as { additifs: FicheAdditif[] }).additifs;
}
