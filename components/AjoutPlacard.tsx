"use client";
/**
 * Noter une date de péremption : après un scan (produit connu) ou à la main.
 * Raccourcis (+3 jours, +1 semaine…) pour aller vite en rangeant les courses.
 */
import { useEffect, useRef, useState } from "react";
import * as m from "motion/react-m";
import { CalendarPlus, Check, X } from "lucide-react";
import { telechargerIcs } from "@/lib/alertes";
import { ajouterAuPlacard } from "@/lib/db";
import { ajouterJours, fichierIcs, jourLocal, typeProbable, type EntreePlacard, type TypeDate } from "@/lib/peremption";
import { classeBoutonPrincipal, classeBoutonSecondaire } from "./EtatMessage";
import { useT } from "@/lib/langue";

export interface ProduitAPlacer {
  libelle: string;
  code?: string;
  image?: string | null;
  categories?: string[];
}

// i18n(libelle) : libellés traduits à l'affichage
const RACCOURCIS: { libelle: string; jours: number }[] = [
  { libelle: "Demain", jours: 1 },
  { libelle: "+3 jours", jours: 3 },
  { libelle: "+1 semaine", jours: 7 },
  { libelle: "+2 semaines", jours: 14 },
  { libelle: "+1 mois", jours: 30 },
  { libelle: "+6 mois", jours: 182 },
];

const dateLongue = (jour: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${jour}T12:00:00`));

// i18n : valeurs traduites à l'affichage
const TYPES = [
  ["dlc", "À consommer jusqu'au", "Frais : viande, laitages…"],
  ["ddm", "De préférence avant", "Épicerie : pâtes, biscuits…"],
] as const;

export function AjoutPlacard({
  produit,
  fermer,
  surAjout,
  rangement = false,
}: {
  produit?: ProduitAPlacer;
  fermer: () => void;
  /** Appelé une fois la date enregistrée. */
  surAjout?: () => void;
  /** Mode « ranger mes courses » : on enchaîne les produits. */
  rangement?: boolean;
}) {
  const t = useT();
  const aujourdhui = jourLocal();
  const [libelle, setLibelle] = useState(produit?.libelle ?? "");
  const [type, setType] = useState<TypeDate>(typeProbable(produit?.categories));
  const [date, setDate] = useState(ajouterJours(aujourdhui, type === "dlc" ? 3 : 30));
  const [ajoute, setAjoute] = useState<EntreePlacard | null>(null);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!produit) champ.current?.focus();
    const echap = (e: KeyboardEvent) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer, produit]);

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    const nom = libelle.trim();
    if (!nom || !date) return;
    setAjoute(await ajouterAuPlacard({ libelle: nom, code: produit?.code, image: produit?.image, categories: produit?.categories, date, type }));
    surAjout?.();
  };

  return (
    <>
      <m.div className="fixed inset-0 z-50 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fermer} aria-hidden />
      <m.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-placard"
        className="pb-securite fixed inset-x-0 bottom-0 z-50 mx-auto max-w-xl px-2 text-texte"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
      >
        <div className="verre-fort max-h-[85dvh] overflow-y-auto rounded-[28px] p-5 shadow-douce">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="titre-placard" className="text-lg font-bold">
              {ajoute ? t("C'est noté") : t("Date de péremption")}
            </h2>
            <button type="button" onClick={fermer} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-bordure" aria-label={t("Fermer")}>
              <X aria-hidden className="size-5" />
            </button>
          </div>

          {ajoute ? (
            <div className="space-y-4" role="status">
              <p className="flex items-start gap-2">
                <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-succes" />
                <span>
                  <strong>{ajoute.libelle}</strong>{" "}
                  {t(ajoute.type === "dlc" ? ": à consommer jusqu'au {date}." : ": de préférence avant le {date}.", {
                    date: dateLongue(ajoute.date, t.locale),
                  })}{" "}
                  {t("Courses + vous préviendra avant, avec des idées pour le finir.")}
                </span>
              </p>
              <div className="grid gap-2">
                <button type="button" className={classeBoutonPrincipal} onClick={fermer}>
                  {rangement ? t("Scanner le produit suivant") : t("Continuer")}
                </button>
                <button
                  type="button"
                  className={classeBoutonSecondaire}
                  onClick={() => telechargerIcs(fichierIcs([ajoute], t), `rappel-${ajoute.libelle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30) || "produit"}.ics`)}
                >
                  <CalendarPlus aria-hidden className="size-5" />{" "}{t("Ajouter un rappel à mon agenda")}</button>
              </div>
            </div>
          ) : (
            <form onSubmit={valider} className="space-y-4">
              {produit ? (
                <p className="font-semibold">{produit.libelle}</p>
              ) : (
                <div>
                  <label htmlFor="placard-nom" className="text-sm text-doux">{t("Produit")}</label>
                  <input
                    ref={champ}
                    id="placard-nom"
                    value={libelle}
                    onChange={(e) => setLibelle(e.target.value)}
                    placeholder={t("Par exemple : restes de lasagnes")}
                    className="mt-1 min-h-12 w-full rounded-[18px] border border-bordure bg-surface-pleine px-4 outline-none focus:border-accent"
                    required
                  />
                </div>
              )}

              <fieldset>
                <legend className="mb-2 text-sm text-doux">{t("Ce qui est écrit sur l'emballage")}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {TYPES.map(([valeur, titre, aide]) => (
                    <label
                      key={valeur}
                      className={`cursor-pointer rounded-[18px] border p-3 text-sm ${type === valeur ? "border-accent bg-accent-doux" : "border-bordure bg-surface-pleine"}`}
                    >
                      <input type="radio" name="type-date" value={valeur} checked={type === valeur} onChange={() => setType(valeur)} className="sr-only" />
                      <span className="block font-semibold">{t(titre)}</span>
                      <span className="text-xs text-doux">{t(aide)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="placard-date" className="text-sm text-doux">{t("Date")}</label>
                <input
                  id="placard-date"
                  type="date"
                  value={date}
                  min={ajouterJours(aujourdhui, -30)}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 min-h-12 w-full rounded-[18px] border border-bordure bg-surface-pleine px-4 text-lg font-semibold outline-none focus:border-accent"
                  required
                />
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Raccourcis de date")}>
                  {RACCOURCIS.map((r) => {
                    const valeur = ajouterJours(aujourdhui, r.jours);
                    return (
                      <button
                        key={r.jours}
                        type="button"
                        onClick={() => setDate(valeur)}
                        aria-pressed={date === valeur}
                        className={`min-h-10 rounded-full border px-3 text-sm font-medium ${date === valeur ? "border-transparent bg-accent text-white dark:text-[#06222a]" : "border-bordure bg-surface-pleine"}`}
                      >
                        {t(r.libelle)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button type="submit" className={`${classeBoutonPrincipal} w-full`}>
                <Check aria-hidden className="size-5" />{" "}{t("Enregistrer")}</button>
              <p className="text-xs text-doux">{t("Enregistré uniquement sur ce téléphone.")}</p>
            </form>
          )}
        </div>
      </m.div>
    </>
  );
}
