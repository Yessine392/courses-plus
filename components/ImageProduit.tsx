"use client";
/* eslint-disable @next/next/no-img-element -- images servies directement par Open Food Facts, sans passer par un optimiseur tiers */
import { Package } from "lucide-react";
import { useT } from "@/lib/langue";

/** Photo du produit (ou pictogramme neutre si elle manque). */
export function ImageProduit({ src, alt, taille = 64, className = "" }: { src: string | null | undefined; alt: string; taille?: number; className?: string }) {
  const t = useT();
  if (!src) {
    return (
      <span
        className={`grid shrink-0 place-items-center rounded-2xl bg-accent-doux text-accent ${className}`}
        style={{ width: taille, height: taille }}
        role="img"
        aria-label={t("Pas de photo disponible")}
      >
        <Package aria-hidden className="size-1/2" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={taille}
      height={taille}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={`shrink-0 rounded-2xl bg-white object-contain p-1 ${className}`}
      style={{ width: taille, height: taille }}
    />
  );
}
