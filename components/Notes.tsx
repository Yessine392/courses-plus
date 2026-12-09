"use client";
/**
 * Les trois indicateurs : Nutri-Score (A→E), NOVA (1→4), Green-Score (A+→F).
 * Chaque note est écrite en clair (jamais seulement une couleur) et lue
 * en entier par les lecteurs d'écran. Les segments se remplissent en cascade.
 */
import * as m from "motion/react-m";
import { useEntreeAnimee } from "@/lib/entree";
import type { GroupeNova, NoteGreen, NoteNutri } from "@/lib/types";
import { useT } from "@/lib/langue";

interface Echelon {
  cle: string;
  libelle: string;
  fond: string;
  texte: string;
}

// Couleurs officielles du Nutri-Score ; texte foncé sur les teintes claires (contraste AA).
export const ECHELLE_NUTRI: Echelon[] = [
  { cle: "a", libelle: "A", fond: "#038141", texte: "#ffffff" },
  { cle: "b", libelle: "B", fond: "#85bb2f", texte: "#0b1220" },
  { cle: "c", libelle: "C", fond: "#fecb02", texte: "#0b1220" },
  { cle: "d", libelle: "D", fond: "#ee8100", texte: "#0b1220" },
  { cle: "e", libelle: "E", fond: "#e63e11", texte: "#ffffff" },
];

// NOVA : même logique de couleurs, sans rouge vif.
export const ECHELLE_NOVA: Echelon[] = [
  { cle: "1", libelle: "1", fond: "#038141", texte: "#ffffff" },
  { cle: "2", libelle: "2", fond: "#fecb02", texte: "#0b1220" },
  { cle: "3", libelle: "3", fond: "#ee8100", texte: "#0b1220" },
  { cle: "4", libelle: "4", fond: "#b8461b", texte: "#ffffff" },
];

export const ECHELLE_GREEN: Echelon[] = [
  { cle: "a-plus", libelle: "A+", fond: "#1a6b3c", texte: "#ffffff" },
  { cle: "a", libelle: "A", fond: "#038141", texte: "#ffffff" },
  { cle: "b", libelle: "B", fond: "#85bb2f", texte: "#0b1220" },
  { cle: "c", libelle: "C", fond: "#fecb02", texte: "#0b1220" },
  { cle: "d", libelle: "D", fond: "#ee8100", texte: "#0b1220" },
  { cle: "e", libelle: "E", fond: "#e0641a", texte: "#0b1220" },
  { cle: "f", libelle: "F", fond: "#b8461b", texte: "#ffffff" },
];

// i18n : valeurs traduites à l'affichage
const DESCRIPTION_NOVA: Record<GroupeNova, string> = {
  1: "aliment brut ou peu transformé",
  2: "ingrédient culinaire transformé",
  3: "aliment transformé",
  4: "aliment ultra-transformé",
};

function Indicateur({
  titre,
  echelle,
  valeur,
  description,
  compact,
  delai = 0,
}: {
  titre: string;
  echelle: Echelon[];
  valeur: string | null;
  description: string;
  compact?: boolean;
  delai?: number;
}) {
  const t = useT();
  const animer = useEntreeAnimee();
  const index = echelle.findIndex((e) => e.cle === valeur);
  const courant = index >= 0 ? echelle[index] : null;
  return (
    <div
      role="img"
      aria-label={description}
      className="flex min-w-0 flex-1 flex-col items-center gap-2 rounded-[20px] border border-bordure bg-surface-pleine/70 px-2 py-3"
    >
      <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-doux">{titre}</span>
      <m.span
        initial={animer ? { scale: 0.6, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 22, delay: delai }}
        className={`grid place-items-center rounded-2xl font-extrabold leading-none ${compact ? "size-11 text-xl" : "size-14 text-3xl"}`}
        style={courant ? { background: courant.fond, color: courant.texte } : undefined}
      >
        {courant ? courant.libelle : <span className="text-base font-semibold text-doux">?</span>}
      </m.span>
      {/* Échelle : les segments se remplissent jusqu'à la note */}
      <span aria-hidden dir="ltr" className="flex w-full max-w-24 gap-0.5">
        {echelle.map((e, i) => (
          <m.span
            key={e.cle}
            className="h-1.5 flex-1 origin-left rounded-full"
            style={{ background: courant && i <= index ? e.fond : "var(--bordure)" }}
            initial={animer ? { scaleX: 0 } : false}
            animate={{ scaleX: 1 }}
            transition={{ delay: delai + 0.15 + i * 0.05, duration: 0.25 }}
          />
        ))}
      </span>
      {!courant && <span className="text-[0.7rem] text-doux">{t("Non calculé")}</span>}
    </div>
  );
}

export function TroisNotes({
  nutri,
  nova,
  green,
  compact,
}: {
  nutri: NoteNutri | null;
  nova: GroupeNova | null;
  green: NoteGreen | null;
  compact?: boolean;
}) {
  const t = useT();
  const lettreGreen = green === "a-plus" ? "A+" : green?.toUpperCase();
  return (
    <div className="flex gap-2">
      <Indicateur
        titre={t("Nutri-Score")}
        echelle={ECHELLE_NUTRI}
        valeur={nutri}
        compact={compact}
        description={nutri ? t("Nutri-Score {note}, sur une échelle de A (meilleur) à E", { note: nutri.toUpperCase() }) : t("Nutri-Score non calculé")}
      />
      <Indicateur
        titre={t("NOVA")}
        echelle={ECHELLE_NOVA}
        valeur={nova ? String(nova) : null}
        compact={compact}
        delai={0.08}
        description={nova ? t("Groupe NOVA {n} sur 4 : {description}", { n: nova, description: t(DESCRIPTION_NOVA[nova]) }) : t("Degré de transformation NOVA inconnu")}
      />
      <Indicateur
        titre={t("Green-Score")}
        echelle={ECHELLE_GREEN}
        valeur={green}
        compact={compact}
        delai={0.16}
        description={green ? t("Green-Score {note}, impact environnemental, de A+ (meilleur) à F", { note: lettreGreen ?? "" }) : t("Green-Score non calculé")}
      />
    </div>
  );
}

/** Pastille compacte (listes, alternatives, comparaison). */
export function PastilleNutri({ note }: { note: NoteNutri | null | undefined }) {
  const t = useT();
  const e = ECHELLE_NUTRI.find((x) => x.cle === note);
  return (
    <span
      dir="ltr"
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
      style={e ? { background: e.fond, color: e.texte } : { background: "var(--bordure)" }}
      aria-label={e ? `Nutri-Score ${e.libelle}` : t("Nutri-Score inconnu")}
    >
      <span aria-hidden className="font-semibold">{t("Nutri")}</span> {e ? e.libelle : "?"}
    </span>
  );
}

export function PastilleNova({ nova }: { nova: GroupeNova | null | undefined }) {
  const t = useT();
  const e = ECHELLE_NOVA.find((x) => x.cle === String(nova));
  return (
    <span
      dir="ltr"
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
      style={e ? { background: e.fond, color: e.texte } : { background: "var(--bordure)" }}
      aria-label={e ? `NOVA ${e.libelle}` : t("NOVA inconnu")}
    >
      <span aria-hidden className="font-semibold">{t("NOVA")}</span> {e ? e.libelle : "?"}
    </span>
  );
}
