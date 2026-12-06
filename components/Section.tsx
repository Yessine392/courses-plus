/** Bloc de la fiche détaillée (carte arrondie avec titre). */
export function Section({ titre, icone, children, id }: { titre: string; icone?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="rounded-[24px] border border-bordure bg-surface-pleine p-4 shadow-douce sm:p-5">
      <h2 id={id} className="mb-3 flex items-center gap-2 text-base font-bold">
        {icone}
        {titre}
      </h2>
      {children}
    </section>
  );
}
