"use client";
/** « Date de péremption » sur la carte du scan et la fiche : ouvre la saisie de la date. */
import { useState } from "react";
import { createPortal } from "react-dom";
import { CalendarClock } from "lucide-react";
import type { Produit } from "@/lib/types";
import dynamic from "next/dynamic";
import { useT } from "@/lib/langue";
import { nomDansLaLangue } from "@/lib/i18n";

// La fenêtre de saisie n'est chargée qu'au premier clic : la fiche reste légère.
const AjoutPlacard = dynamic(() => import("./AjoutPlacard").then((m) => m.AjoutPlacard), { ssr: false });

export function BoutonPeremption({ produit }: { produit: Produit }) {
  const t = useT();
  const [ouvert, setOuvert] = useState(false);
  if (produit.famille === "beaute") return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[18px] border border-bordure bg-surface-pleine px-3 text-sm font-semibold transition active:scale-[0.97]"
      >
        <CalendarClock aria-hidden className="size-5" />{" "}{t("Date de péremption")}</button>
      {/* Rendu dans <body> seulement une fois ouvert (rien à faire correspondre avec la page reçue du serveur). */}
      {ouvert &&
        createPortal(
          <AjoutPlacard
            produit={{ libelle: nomDansLaLangue(produit, t) ?? t("Produit {code}", { code: produit.code }), code: produit.code, image: produit.imagePetite, categories: produit.categories }}
            fermer={() => setOuvert(false)}
          />,
          document.body,
        )}
    </>
  );
}
