"use client";
/** Saisie manuelle du code-barres (si la caméra est refusée ou le code abîmé). */
import { useEffect, useRef, useState } from "react";
import * as m from "motion/react-m";
import { Search, X } from "lucide-react";
import { cleGs1Valide, formatCodeAccepte, nettoyerCode } from "@/lib/codebarre";
import { classeBoutonPrincipal } from "./EtatMessage";
import { useT } from "@/lib/langue";
import { fr } from "@/lib/i18n";

export function SaisieManuelle({ fermer, valider }: { fermer: () => void; valider: (code: string) => void }) {
  const t = useT();
  const [valeur, setValeur] = useState("");
  const [avertissement, setAvertissement] = useState<string | null>(null);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    champ.current?.focus();
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer]);

  const soumettre = (e: React.FormEvent) => {
    e.preventDefault();
    const code = nettoyerCode(valeur);
    if (!formatCodeAccepte(code)) {
      setAvertissement(fr("Un code-barres compte en général 8 ou 13 chiffres."));
      return;
    }
    // Clé de contrôle fausse : on prévient une fois, puis on laisse chercher.
    if (!cleGs1Valide(code) && avertissement === null) {
      setAvertissement(fr("Ce code semble mal recopié (dernier chiffre de contrôle). Vérifiez-le, ou validez à nouveau pour chercher quand même."));
      return;
    }
    valider(code);
  };

  return (
    <>
      <m.div
        className="fixed inset-0 z-50 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={fermer}
        aria-hidden
      />
      <m.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-saisie"
        className="pb-securite fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl px-2 text-texte"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
      >
        <form onSubmit={soumettre} className="verre-fort rounded-[28px] p-5 shadow-douce">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="titre-saisie" className="text-lg font-bold">{t("Saisir le code-barres")}</h2>
            <button type="button" onClick={fermer} className="grid size-11 place-items-center rounded-full hover:bg-bordure" aria-label={t("Fermer")}>
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <label htmlFor="code" className="text-sm text-doux">{t("Les chiffres sous les barres, par exemple 3017624010701")}</label>
          <input
            ref={champ}
            id="code"
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="search"
            value={valeur}
            onChange={(e) => {
              setValeur(e.target.value);
              setAvertissement(null);
            }}
            aria-invalid={avertissement !== null}
            aria-describedby={avertissement ? "aide-code" : undefined}
            className="mt-2 w-full rounded-[18px] border border-bordure bg-surface-pleine px-4 py-3.5 text-xl font-semibold tracking-[0.12em] tabular-nums outline-none focus:border-accent"
            placeholder="0000000000000"
          />
          {avertissement && (
            <p id="aide-code" role="alert" className="mt-2 text-sm text-alerte">
              {t(avertissement)}
            </p>
          )}
          <button type="submit" className={`${classeBoutonPrincipal} mt-4 w-full`}>
            <Search aria-hidden className="size-5" />{" "}{t("Rechercher")}</button>
        </form>
      </m.div>
    </>
  );
}
