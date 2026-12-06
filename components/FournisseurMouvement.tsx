"use client";
/**
 * Animations Motion chargées à la demande (LazyMotion) pour alléger le premier affichage.
 * `reducedMotion="user"` respecte le réglage « Réduire les animations » du système.
 */
import { LazyMotion, MotionConfig } from "motion/react";

const fonctions = () => import("motion/react").then((m) => m.domMax);

export function FournisseurMouvement({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={fonctions} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
