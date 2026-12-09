"use client";
/** Trois produits mieux notés de la même catégorie (choisis sur le téléphone selon Mes critères). */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import * as m from "motion/react-m";
import { choisirAlternatives, meriteAlternatives } from "@/lib/alternatives";
import { chargerAlternatives, IndisponibleTemporairement } from "@/lib/api";
import { useCriteres } from "@/lib/hooks";
import { aDesCriteres } from "@/lib/preferences";
import type { Candidat, Produit } from "@/lib/types";
import { ImageProduit } from "./ImageProduit";
import { PastilleNova, PastilleNutri } from "./Notes";
import { Section } from "./Section";
import { useT } from "@/lib/langue";

export function Alternatives({ produit }: { produit: Produit }) {
  const t = useT();
  const criteres = useCriteres();
  const [candidats, setCandidats] = useState<Candidat[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [patience, setPatience] = useState<number | null>(null); // secondes avant un nouvel essai
  const utile = meriteAlternatives(produit) && produit.categories.some((c) => c.startsWith("en:"));

  useEffect(() => {
    if (!utile) return;
    let annule = false;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const essayer = (essai: number) => {
      chargerAlternatives(produit)
        .then((c) => {
          if (annule) return;
          setPatience(null);
          setCandidats(c);
        })
        .catch((e: unknown) => {
          if (annule) return;
          // Limite d'Open Food Facts atteinte : un seul nouvel essai automatique, si l'attente est courte.
          const attente = e instanceof IndisponibleTemporairement ? e.reessayerDansS : null;
          if (essai === 0 && attente !== null && attente <= 60) {
            setPatience(attente);
            minuteur = setTimeout(() => essayer(1), attente * 1000);
          } else {
            setPatience(null);
            setErreur(true);
          }
        });
    };
    essayer(0);
    return () => {
      annule = true;
      clearTimeout(minuteur);
    };
  }, [produit, utile]);

  if (!utile) return null;
  const choix = candidats ? choisirAlternatives(produit, candidats, criteres) : [];

  return (
    <Section titre={t("Meilleures alternatives")} id="titre-alternatives" icone={<Sparkles aria-hidden className="size-5 text-accent" />}>
      {!candidats && !erreur && (
        <ul className="space-y-2" aria-busy="true" aria-label={t("Recherche d'alternatives")}>
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-16 animate-pulse rounded-2xl bg-bordure" />
          ))}
        </ul>
      )}
      {patience !== null && !erreur && (
        <p className="mb-2 text-sm text-doux" role="status">
          {t("La recherche est très demandée en ce moment. Nouvel essai automatique dans {n} secondes.", { n: patience })}
        </p>
      )}
      {erreur && <p className="text-sm text-doux">{t("La recherche d'alternatives est indisponible pour le moment. Réessayez plus tard.")}</p>}
      {candidats && choix.length === 0 && (
        <p className="text-sm text-doux">
          {aDesCriteres(criteres)
            ? t("Pas d'alternative mieux notée trouvée dans cette catégorie qui respecte vos critères.")
            : t("Pas d'alternative mieux notée trouvée dans cette catégorie.")}
        </p>
      )}
      {choix.length > 0 && (
        <ul className="space-y-2">
          {choix.map((c, i) => (
            <m.li key={c.code} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <Link
                href={`/produit/${c.code}`}
                className="flex items-center gap-3 rounded-2xl border border-bordure p-2 pe-3 transition-colors hover:bg-accent-doux"
              >
                <ImageProduit src={c.imagePetite} alt="" taille={52} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.nom}</span>
                  {c.marque && <span className="block truncate text-sm text-doux">{c.marque}</span>}
                  <span className="mt-1 flex gap-1.5">
                    <PastilleNutri note={c.nutriScore} />
                    <PastilleNova nova={c.nova} />
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-doux rtl:-scale-x-100" />
              </Link>
            </m.li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-doux">{t("Produits populaires de la même catégorie, avec un meilleur Nutri-Score ou un groupe NOVA plus faible. Source : Open Food Facts.")}</p>
    </Section>
  );
}
