"use client";
/**
 * Les trois indicateurs : Nutri-Score (A→E), NOVA (1→4), Green-Score (A+→F).
 * Chaque note est écrite en clair (jamais seulement une couleur) et lue
 * en entier par les lecteurs d'écran. Les segments se remplissent en cascade.
 */
import * as m from "motion/react-m";
import { useEntreeAnimee } from "@/lib/entree";
import type { GroupeNova, NoteGreen, NoteNutri } from "@/lib/types";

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
      <span aria-hidden className="flex w-full max-w-24 gap-0.5">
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
      {!courant && <span className="text-[0.7rem] text-doux">Non calculé</span>}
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
  const lettreGreen = green === "a-plus" ? "A+" : green?.toUpperCase();
  return (
    <div className="flex gap-2">
      <Indicateur
        titre="Nutri-Score"
        echelle={ECHELLE_NUTRI}
        valeur={nutri}
        compact={compact}
        description={nutri ? `Nutri-Score ${nutri.toUpperCase()}, sur une échelle de A (meilleur) à E` : "Nutri-Score non calculé"}
      />
      <Indicateur
        titre="NOVA"
        echelle={ECHELLE_NOVA}
        valeur={nova ? String(nova) : null}
        compact={compact}
        delai={0.08}
        description={nova ? `Groupe NOVA ${nova} sur 4 : ${DESCRIPTION_NOVA[nova]}` : "Degré de transformation NOVA inconnu"}
      />
      <Indicateur
        titre="Green-Score"
        echelle={ECHELLE_GREEN}
        valeur={green}
        compact={compact}
        delai={0.16}
        description={green ? `Green-Score ${lettreGreen}, impact environnemental, de A+ (meilleur) à F` : "Green-Score non calculé"}
      />
    </div>
  );
}

/** Pastille compacte (listes, alternatives, comparaison). */
export function PastilleNutri({ note }: { note: NoteNutri | null | undefined }) {
  const e = ECHELLE_NUTRI.find((x) => x.cle === note);
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
      style={e ? { background: e.fond, color: e.texte } : { background: "var(--bordure)" }}
      aria-label={e ? `Nutri-Score ${e.libelle}` : "Nutri-Score inconnu"}
    >
      <span aria-hidden className="font-semibold">Nutri</span> {e ? e.libelle : "?"}
    </span>
  );
}

export function PastilleNova({ nova }: { nova: GroupeNova | null | undefined }) {
  const e = ECHELLE_NOVA.find((x) => x.cle === String(nova));
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
      style={e ? { background: e.fond, color: e.texte } : { background: "var(--bordure)" }}
      aria-label={e ? `NOVA ${e.libelle}` : "NOVA inconnu"}
    >
      <span aria-hidden className="font-semibold">NOVA</span> {e ? e.libelle : "?"}
    </span>
  );
}
