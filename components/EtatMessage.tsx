/** Message d'état bienveillant avec une action proposée (erreur, vide, hors ligne…). */
export function EtatMessage({
  icone,
  titre,
  children,
  actions,
}: {
  icone: React.ReactNode;
  titre: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-[22px] bg-accent-doux text-accent">{icone}</div>
      <h2 className="text-lg font-bold">{titre}</h2>
      {children && <div className="mt-2 max-w-sm text-doux">{children}</div>}
      {actions && <div className="mt-5 flex w-full max-w-xs flex-col gap-2">{actions}</div>}
    </div>
  );
}

/** Bouton principal (dégradé aurore) et secondaire, gros et faciles à toucher. */
export const classeBoutonPrincipal =
  "aurore inline-flex min-h-12 items-center justify-center gap-2 rounded-[18px] px-5 font-semibold text-white shadow-douce transition active:scale-[0.98]";
export const classeBoutonSecondaire =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[18px] border border-bordure bg-surface-pleine px-5 font-semibold transition active:scale-[0.98]";
