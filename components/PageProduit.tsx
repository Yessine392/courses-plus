"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CloudOff, PackageSearch, RefreshCw, ServerCrash } from "lucide-react";
import { chargerProduit, type EtatChargement } from "@/lib/api";
import { ajouterHistorique } from "@/lib/db";
import { EntreeAnimee } from "@/lib/entree";
import { formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { lienAjoutOff } from "@/lib/off";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonPrincipal, classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { FicheProduit } from "./FicheProduit";
import { useT } from "@/lib/langue";

/** /produit?code=… : en ligne, on bascule sur la fiche rendue par le serveur ; hors ligne, on lit l'historique. */
export function PageProduitHorsLigne() {
  const code = nettoyerCode(useSearchParams().get("code") ?? "");
  const router = useRouter();
  useEffect(() => {
    if (formatCodeAccepte(code) && navigator.onLine) router.replace(`/produit/${code}${window.location.hash}`);
  }, [code, router]);
  return <PageProduit code={code} />;
}

export function PageProduit({ code, initial }: { code: string; initial?: EtatChargement }) {
  const t = useT();
  // Fiche déjà rendue par le serveur pour ce code : rien à recharger.
  const initialValide = initial && (initial.etat === "trouve" ? initial.produit.code : initial.code) === code ? initial : null;
  const [etat, setEtat] = useState<EtatChargement | null>(initialValide);
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    if (!formatCodeAccepte(code)) return;
    if (initialValide && essai === 0) {
      if (initialValide.etat === "trouve") void ajouterHistorique(initialValide.produit).catch(() => undefined);
      return;
    }
    let annule = false;
    chargerProduit(code).then((r) => {
      if (annule) return;
      setEtat(r);
      if (r.etat === "trouve" && !r.depuisCache) void ajouterHistorique(r.produit).catch(() => undefined);
    });
    return () => {
      annule = true;
    };
    // initialValide ne change pas pendant la vie de la page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, essai]);

  const actuel = etat && (etat.etat === "trouve" ? etat.produit.code : etat.code) === code ? etat : initialValide;

  return (
    <div className="min-h-[100dvh] px-3">
      <EnTetePage titre={t("Fiche produit")} retour />
      {!formatCodeAccepte(code) ? (
        <EtatMessage icone={<PackageSearch aria-hidden className="size-8" />} titre={t("Code-barres manquant")} actions={<Link href="/" className={classeBoutonPrincipal}>{t("Scanner un produit")}</Link>} />
      ) : !actuel ? (
        <div aria-busy="true" className="min-h-[100dvh] space-y-3">
          <div className="h-72 animate-pulse rounded-[28px] bg-bordure" />
          <div className="h-40 animate-pulse rounded-[24px] bg-bordure" />
        </div>
      ) : actuel.etat === "trouve" ? (
        <EntreeAnimee value={actuel !== initialValide}>
          <FicheProduit produit={actuel.produit} depuisCache={actuel.depuisCache} />
        </EntreeAnimee>
      ) : actuel.etat === "inconnu" ? (
        <EtatMessage
          icone={<PackageSearch aria-hidden className="size-8" />}
          titre={t("Ce produit n'est pas encore dans la base commune")}
          actions={
            <a href={lienAjoutOff(code)} target="_blank" rel="noreferrer" className={classeBoutonPrincipal}>{t("L'ajouter sur Open Food Facts")}</a>
          }
        >
          {t("Le code {code} n'a pas encore de fiche. En ajoutant quelques photos sur Open Food Facts, vous aidez toute la communauté.", { code })}
        </EtatMessage>
      ) : (
        <EtatMessage
          icone={actuel.etat === "hors-ligne" ? <CloudOff aria-hidden className="size-8" /> : <ServerCrash aria-hidden className="size-8" />}
          titre={actuel.etat === "hors-ligne" ? t("Pas de réseau pour le moment") : t("Open Food Facts ne répond pas")}
          actions={
            <>
              <button type="button" onClick={() => { setEtat(null); setEssai((n) => n + 1); }} className={classeBoutonPrincipal}>
                <RefreshCw aria-hidden className="size-5" />{" "}{t("Réessayer")}</button>
              <Link href="/historique" className={classeBoutonSecondaire}>{t("Voir mon historique")}</Link>
            </>
          }
        >
          {actuel.etat === "hors-ligne"
            ? t("Cette fiche n'a jamais été ouverte sur ce téléphone, elle n'est donc pas disponible hors ligne.")
            : `${t(actuel.message)} ${t("Réessayez dans quelques secondes.")}`}
        </EtatMessage>
      )}
    </div>
  );
}
