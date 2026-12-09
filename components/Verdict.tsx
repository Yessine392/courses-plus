"use client";
/** Bandeau « Compatible » / « Attention » selon Mes critères. */
import Link from "next/link";
import { CircleAlert, CircleCheck, CircleHelp, SlidersHorizontal } from "lucide-react";
import { analyserProduit } from "@/lib/preferences";
import { useCriteres } from "@/lib/hooks";
import type { Produit } from "@/lib/types";
import { useT } from "@/lib/langue";

export function Verdict({ produit, detail = false }: { produit: Produit; detail?: boolean }) {
  const t = useT();
  const criteres = useCriteres();
  const v = analyserProduit(produit, criteres, t);

  if (v.statut === "sans-criteres") {
    if (!detail) return null;
    return (
      <Link href="/criteres" className="flex items-center gap-3 rounded-[20px] border border-dashed border-bordure px-4 py-3 text-sm text-doux">
        <SlidersHorizontal aria-hidden className="size-5 shrink-0" />{t("Indiquez vos allergies ou votre régime pour savoir si ce produit vous convient.")}</Link>
    );
  }

  const style = {
    compatible: { Icone: CircleCheck, classes: "bg-succes-doux text-succes" },
    attention: { Icone: CircleAlert, classes: "bg-alerte-doux text-alerte" },
    "a-verifier": { Icone: CircleHelp, classes: "bg-accent-doux text-accent" },
  }[v.statut];

  return (
    <div role="status" className={`rounded-[20px] px-4 py-3 ${style.classes}`}>
      <p className="flex items-center gap-2 font-semibold">
        <style.Icone aria-hidden className="size-5 shrink-0" />
        {v.titre}
      </p>
      {detail && v.alertes.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 ps-9 text-sm">
          {v.alertes.map((a) => (
            <li key={a.message}>{a.message}</li>
          ))}
        </ul>
      )}
      {(v.statut !== "compatible" || detail) && (
        <p className="mt-1 ps-7 text-xs opacity-90">{t("En cas d'allergie, l'étiquette du produit fait foi.")}</p>
      )}
    </div>
  );
}
