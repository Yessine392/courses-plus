"use client";
/**
 * Animations Motion chargées à la demande (LazyMotion) pour alléger le premier affichage.
 * `reducedMotion="user"` respecte le réglage « Réduire les animations » du système.
 */
import { LazyMotion, MotionConfig } from "motion/react";

/** Les fonctions d'animation se chargent quand le navigateur est inactif, après le premier affichage. */
const fonctions = () =>
  new Promise<void>((ok) => {
    if (typeof window !== "undefined" && "requestIdleCallback" in window) requestIdleCallback(() => ok(), { timeout: 2500 });
    else setTimeout(ok, 300);
  }).then(() => import("motion/react").then((m) => m.domMax));

export function FournisseurMouvement({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={fonctions} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
