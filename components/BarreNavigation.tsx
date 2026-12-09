"use client";
/**
 * Navigation basse, utilisable d'une main : gros boutons, libellés visibles.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, ListChecks, Refrigerator, ScanLine, SlidersHorizontal } from "lucide-react";
import * as m from "motion/react-m";
import { lirePlacard } from "@/lib/db";
import { useAujourdhui, useDonneesLocales } from "@/lib/hooks";
import { aSignaler, type EntreePlacard } from "@/lib/peremption";
import { useT } from "@/lib/langue";
import { pluriel } from "@/lib/i18n";

// i18n(libelle) : libellés traduits à l'affichage
const LIENS = [
  { href: "/", libelle: "Scanner", Icone: ScanLine },
  { href: "/liste", libelle: "Liste", Icone: ListChecks },
  { href: "/placard", libelle: "Placard", Icone: Refrigerator },
  { href: "/historique", libelle: "Historique", Icone: History },
  { href: "/criteres", libelle: "Critères", Icone: SlidersHorizontal },
];

export function BarreNavigation() {
  const t = useT();
  const chemin = usePathname();
  const { donnees: placard } = useDonneesLocales(lirePlacard, [] as EntreePlacard[]);
  const aujourdhui = useAujourdhui();
  const urgents = aujourdhui ? aSignaler(placard, aujourdhui, 1).length : 0;
  return (
    <nav aria-label={t("Navigation principale")} className="pb-securite pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3">
      <ul className="verre pointer-events-auto flex w-full max-w-md items-stretch justify-between gap-1 rounded-[28px] p-1.5 shadow-douce">
        {LIENS.map(({ href, libelle, Icone }) => {
          const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[0.72rem] font-semibold transition-colors ${
                  actif ? "text-white" : "text-doux hover:text-texte"
                }`}
              >
                {actif && (
                  <m.span
                    layoutId="onglet-actif"
                    className="aurore absolute inset-0 rounded-[22px]"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <Icone aria-hidden className="relative size-[22px]" strokeWidth={2.2} />
                <span className="relative">{t(libelle)}</span>
                {href === "/placard" && urgents > 0 && (
                  <span className="absolute end-[18%] top-1 grid min-w-5 place-items-center rounded-full bg-alerte px-1 text-[0.65rem] font-bold leading-5 text-white dark:text-[#1a0d00]">
                    {urgents}
                    <span className="sr-only"> {pluriel(t, urgents, "produit à finir vite", "produits à finir vite")}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
