/**
 * Lecture d'un produit côté serveur, mise en cache 24 h (cache Next.js).
 * Partagée par la route /api/produit/{code} et la fiche rendue sur le serveur.
 */
import { cacheLife } from "next/cache";
import { lireProduitOff } from "./off";
import type { ReponseProduit } from "./types";

export async function produitEnCache(code: string): Promise<ReponseProduit> {
  "use cache";
  const produit = await lireProduitOff(code);
  if (produit) {
    cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
    return { statut: "trouve", produit };
  }
  // Un produit inconnu peut être ajouté à tout moment : cache plus court.
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  return { statut: "inconnu", code };
}
