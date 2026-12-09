"use client";
/**
 * « Mes données » : sauvegarde dans un fichier et restauration, pour changer de
 * téléphone sans compte. Le fichier reste chez la personne (aucun serveur).
 */
import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { exporterDonnees, restaurerDonnees } from "@/lib/db";
import { pluriel } from "@/lib/i18n";
import { useT } from "@/lib/langue";
import { jourLocal } from "@/lib/peremption";
import { aDesCriteres, chargerCriteres, CRITERES_PAR_DEFAUT, enregistrerCriteres } from "@/lib/preferences";
import { lireSauvegarde, nomFichierSauvegarde } from "@/lib/sauvegarde";
import { classeBoutonSecondaire } from "./EtatMessage";
import { Section } from "./Section";

export function MesDonnees() {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const fichier = useRef<HTMLInputElement>(null);

  const sauvegarder = async () => {
    const donnees = await exporterDonnees(chargerCriteres());
    const nom = nomFichierSauvegarde(jourLocal());
    const blob = new Blob([JSON.stringify(donnees)], { type: "application/json" });
    const f = new File([blob], nom, { type: "application/json" });
    // Sur téléphone, le partage permet de l'enregistrer dans Fichiers, un drive ou de se l'envoyer.
    if (navigator.canShare?.({ files: [f] })) {
      const partage = await navigator.share({ files: [f], title: nom }).then(
        () => true,
        (e: unknown) => e instanceof DOMException && e.name === "AbortError",
      );
      if (partage) return;
    }
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = nom;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10_000);
    setMessage(t("Sauvegarde enregistrée : {nom}.", { nom }));
  };

  const restaurer = async (f: File | undefined) => {
    if (!f) return;
    let s = null;
    try {
      s = lireSauvegarde(JSON.parse(await f.text()));
    } catch {
      s = null;
    }
    if (!s) {
      setMessage(t("Ce fichier n'est pas une sauvegarde de Courses +."));
      return;
    }
    const r = await restaurerDonnees(s);
    // Critères : repris de la sauvegarde seulement si aucun n'est encore choisi ici.
    if (s.criteres && !aDesCriteres(chargerCriteres())) enregistrerCriteres({ ...CRITERES_PAR_DEFAUT, ...s.criteres });
    setMessage(
      t("Restauration terminée : {produits}, {articles}, {dates}.", {
        produits: pluriel(t, r.produits, "{n} produit ajouté à l'historique", "{n} produits ajoutés à l'historique"),
        articles: pluriel(t, r.articles, "{n} article de liste", "{n} articles de liste"),
        dates: pluriel(t, r.dates, "{n} date de péremption", "{n} dates de péremption"),
      }),
    );
  };

  return (
    <Section titre={t("Mes données")} id="titre-donnees">
      <p className="mb-3 text-sm text-doux">
        {t("Tout est enregistré sur ce téléphone. Pour changer de téléphone, enregistrez une sauvegarde puis ouvrez-la sur le nouveau : rien ne passe par un serveur.")}
      </p>
      <div className="grid gap-2">
        <button type="button" className={classeBoutonSecondaire} onClick={() => void sauvegarder()}>
          <Download aria-hidden className="size-5" /> {t("Enregistrer une sauvegarde")}
        </button>
        <button type="button" className={classeBoutonSecondaire} onClick={() => fichier.current?.click()}>
          <Upload aria-hidden className="size-5" /> {t("Restaurer une sauvegarde")}
        </button>
        <input
          ref={fichier}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void restaurer(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}
      <p className="mt-3 text-xs text-doux">{t("La restauration ajoute les données sans rien effacer de ce téléphone.")}</p>
    </Section>
  );
}
