"use client";
/** À l'ouverture de l'appli : pastille de l'icône et notification du jour pour les produits à finir. */
import { useEffect } from "react";
import { verifierPlacard } from "@/lib/alertes";
import { useT } from "@/lib/langue";

export function VerificationPlacard() {
  const t = useT();
  useEffect(() => {
    const lancer = () => void verifierPlacard(t).catch(() => undefined);
    // Un peu après le premier affichage, pour ne pas le ralentir.
    const minuteur = setTimeout(lancer, 2500);
    const auRetour = () => document.visibilityState === "visible" && lancer();
    document.addEventListener("visibilitychange", auRetour);
    return () => {
      clearTimeout(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [t]);
  return null;
}
