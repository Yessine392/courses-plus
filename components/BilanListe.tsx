"use client";
/**
 * Bilan de la liste : répartition Nutri-Score et NOVA des produits scannés,
 * et produits qui gagneraient à être remplacés. Calculé sur le téléphone.
 */
import Link from "next/link";
import { ArrowRight, PieChart } from "lucide-react";
import { bilanListe } from "@/lib/bilan";
import { lireProduitsDeLaListe } from "@/lib/db";
import { useDonneesLocales } from "@/lib/hooks";
import type { ProduitBilan } from "@/lib/bilan";
import { PastilleNova, PastilleNutri } from "./Notes";
import { useT } from "@/lib/langue";

const COULEUR_NUTRI = { a: "#038141", b: "#85bb2f", c: "#fecb02", d: "#ee8100", e: "#e63e11", inconnu: "var(--bordure)" } as const;
const COULEUR_NOVA = { 1: "#038141", 2: "#fecb02", 3: "#ee8100", 4: "#e63e11", inconnu: "var(--bordure)" } as const;

function Barre<K extends string | number>({ titre, valeurs, couleurs, libelle }: { titre: string; valeurs: Record<K, number>; couleurs: Record<K, string>; libelle: (k: K) => string }) {
  const entrees = (Object.entries(valeurs) as [string, number][]).filter(([, n]) => n > 0) as unknown as [K, number][];
  const total = entrees.reduce((s, [, n]) => s + n, 0);
  const description = entrees.map(([k, n]) => `${libelle(k)} : ${n}`).join(" · ");
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{titre}</p>
      <div role="img" aria-label={`${titre}. ${description}`} className="flex h-3 overflow-hidden rounded-full bg-bordure">
        {entrees.map(([k, n]) => (
          <span key={String(k)} style={{ width: `${(n / total) * 100}%`, background: couleurs[k] }} />
        ))}
      </div>
      <p aria-hidden className="mt-1 text-xs text-doux">
        {description}
      </p>
    </div>
  );
}

export function BilanListe() {
  const t = useT();
  const { donnees } = useDonneesLocales(lireProduitsDeLaListe, [] as ProduitBilan[]);
  const b = bilanListe(donnees);
  if (b.total < 2) return null;

  return (
    <section aria-labelledby="titre-bilan" className="mb-4 rounded-[24px] border border-bordure bg-surface-pleine p-4 shadow-douce">
      <h2 id="titre-bilan" className="mb-3 flex items-center gap-2 font-bold">
        <PieChart aria-hidden className="size-5 text-accent" />{" "}{t("Bilan de la liste")}</h2>
      {b.moyenneNutri && (
        <p className="mb-3 flex items-center gap-2 text-sm">
          {t("Nutri-Score moyen des {n} produits scannés :", { n: b.total })} <PastilleNutri note={b.moyenneNutri} />
        </p>
      )}
      <div className="space-y-3">
        <Barre titre={t("Nutri-Score")} valeurs={b.nutri} couleurs={COULEUR_NUTRI} libelle={(k) => (k === "inconnu" ? t("non noté") : k.toUpperCase())} />
        <Barre titre={t("Transformation (NOVA)")} valeurs={b.nova} couleurs={COULEUR_NOVA} libelle={(k) => (k === "inconnu" ? t("inconnu") : `NOVA ${k}`)} />
      </div>
      {b.aRemplacer.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">{t("À remplacer, si vous le souhaitez")}</p>
          <ul className="space-y-1.5">
            {b.aRemplacer.map((p) => (
              <li key={p.code}>
                <Link href={`/produit/${p.code}#titre-alternatives`} className="flex items-center gap-2 rounded-2xl px-2 py-1.5 text-sm hover:bg-bordure">
                  <span className="min-w-0 flex-1 truncate">{p.nom ?? p.code}</span>
                  <PastilleNutri note={p.nutriScore} />
                  <PastilleNova nova={p.nova} />
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-doux rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-doux">{t("Chaque fiche propose des alternatives mieux notées, triées selon vos critères.")}</p>
        </div>
      )}
    </section>
  );
}
