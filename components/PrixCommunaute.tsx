"use client";
/**
 * Prix relevés par la communauté Open Prices (en magasin, photos d'étiquettes
 * ou de tickets). Lecture seule : aucune position demandée, aucun compte.
 */
import { useEffect, useState } from "react";
import { ExternalLink, Tag } from "lucide-react";
import { formaterPrix, prixMedian } from "@/lib/prix";
import type { PrixReleve } from "@/lib/types";
import { Section } from "./Section";
import { useT } from "@/lib/langue";
import { pluriel } from "@/lib/i18n";

const dateCourte = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(iso));

export function PrixCommunaute({ code }: { code: string }) {
  const t = useT();
  const [prix, setPrix] = useState<PrixReleve[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let annule = false;
    fetch(`/api/prix/${code}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("indisponible"))))
      .then((j: { prix: PrixReleve[] }) => !annule && setPrix(j.prix))
      .catch(() => !annule && setErreur(true));
    return () => {
      annule = true;
    };
  }, [code]);

  // Pas de bruit si le service ne répond pas ou si personne n'a encore relevé de prix : un simple lien suffit.
  const median = prix ? prixMedian(prix) : null;
  return (
    <Section titre={t("Prix relevés")} id="titre-prix" icone={<Tag aria-hidden className="size-5 text-accent" />}>
      {!prix && !erreur && <div aria-busy="true" className="h-16 animate-pulse rounded-2xl bg-bordure" />}
      {(erreur || (prix && prix.length === 0)) && (
        <p className="text-sm text-doux">{erreur ? t("Les prix sont indisponibles pour le moment.") : t("Aucun prix relevé pour ce produit pour l'instant.")}</p>
      )}
      {prix && prix.length > 0 && (
        <>
          {median !== null && (
            <p className="mb-3">
              {t("Prix habituel :")} <span className="text-lg font-bold">{formaterPrix(median, "EUR", t.locale)}</span>
              <span className="text-sm text-doux"> {pluriel(t, prix.length, "(médiane de {n} relevé)", "(médiane de {n} relevés)")}</span>
            </p>
          )}
          <ul className="divide-y divide-bordure text-sm">
            {prix.slice(0, 5).map((p, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.enLigne ? t("En ligne") : (p.magasin ?? t("Magasin non précisé"))}</span>
                  <span className="text-xs text-doux">
                    {[p.ville, p.pays && p.pays !== "FR" ? p.pays : null, dateCourte(p.date, t.locale)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 font-semibold">
                  {formaterPrix(p.prix, p.devise, t.locale)}
                  {p.promo && <span className="ms-1 rounded-full bg-succes-doux px-2 py-0.5 text-xs text-succes">{t("promo")}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-xs text-doux">
        {t("Source :")}{" "}
        <a className="font-semibold text-accent underline underline-offset-2" href="https://prices.openfoodfacts.org/" target="_blank" rel="noreferrer">
          Open Prices <ExternalLink aria-hidden className="inline size-3" />
        </a>
        {t(", des prix photographiés en magasin par la communauté. Vous pouvez y ajouter les vôtres.")}
      </p>
    </Section>
  );
}
