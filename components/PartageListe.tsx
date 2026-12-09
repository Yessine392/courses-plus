"use client";
/**
 * Partage de la liste : lien ou code QR, sans compte ni serveur.
 * Le contenu de la liste est dans la partie « # » du lien, jamais envoyée au serveur.
 */
import { useEffect, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";
import type { ArticleListe } from "@/lib/db";
import { encoderListe, lienPartage } from "@/lib/partage";
import { classeBoutonPrincipal, classeBoutonSecondaire } from "./EtatMessage";
import { useT } from "@/lib/langue";
import { pluriel } from "@/lib/i18n";

/** Au-delà, le code QR devient trop dense pour être lu facilement par une caméra. */
const LONGUEUR_MAX_QR = 1200;

export function PartageListe({ articles, fermer }: { articles: ArticleListe[]; fermer: () => void }) {
  const t = useT();
  const [lien, setLien] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const aPartager = articles.filter((a) => !a.coche);

  useEffect(() => {
    let annule = false;
    void (async () => {
      const code = await encoderListe(aPartager.map((a) => (a.code ? { libelle: a.libelle, code: a.code } : { libelle: a.libelle })));
      const url = lienPartage(window.location.origin, code);
      if (annule) return;
      setLien(url);
      if (url.length <= LONGUEUR_MAX_QR) {
        const { renderSVG } = await import("uqr"); // chargé seulement à l'ouverture du partage
        if (!annule) setQr(renderSVG(url, { border: 2 }));
      }
    })();
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => {
      annule = true;
      window.removeEventListener("keydown", echap);
    };
    // La liste partagée est figée à l'ouverture du panneau.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const partager = async () => {
    if (!lien) return;
    if (navigator.share) {
      await navigator.share({ title: t("Ma liste de courses"), text: t("Ma liste de courses (Courses +)"), url: lien }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(lien).catch(() => undefined);
    setCopie(true);
  };

  const copier = async () => {
    if (!lien) return;
    await navigator.clipboard?.writeText(lien).catch(() => undefined);
    setCopie(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-2 sm:items-center" onClick={fermer}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-partage"
        className="pb-securite w-full max-w-md rounded-[28px] bg-surface-pleine p-5 shadow-douce"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="titre-partage" className="text-lg font-bold">
            {pluriel(t, aPartager.length, "Partager la liste ({n} article)", "Partager la liste ({n} articles)")}
          </h2>
          <button type="button" onClick={fermer} aria-label={t("Fermer")} className="grid size-11 place-items-center rounded-full text-doux hover:bg-bordure">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {qr ? (
          <div
            className="mx-auto mb-3 aspect-square w-56 rounded-2xl bg-white p-2 [&_svg]:size-full"
            role="img"
            aria-label={t("Code QR du lien de la liste")}
            dangerouslySetInnerHTML={{ __html: qr }}
          />
        ) : (
          lien && <p className="mb-3 text-sm text-doux">{t("La liste est trop longue pour un code QR : partagez plutôt le lien.")}</p>
        )}
        <p className="mb-4 text-sm text-doux">{t("L'autre personne scanne ce code ou ouvre le lien, puis ajoute les articles à sa liste. Rien ne passe par notre serveur : la liste est contenue dans le lien lui-même.")}</p>
        <div className="grid gap-2">
          <button type="button" className={classeBoutonPrincipal} onClick={() => void partager()} disabled={!lien}>
            <Share2 aria-hidden className="size-5" />{" "}{t("Envoyer le lien")}</button>
          <button type="button" className={classeBoutonSecondaire} onClick={() => void copier()} disabled={!lien}>
            {copie ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />} {copie ? t("Lien copié") : t("Copier le lien")}
          </button>
        </div>
      </section>
    </div>
  );
}
