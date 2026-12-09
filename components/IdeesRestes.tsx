"use client";
/** Idées pour finir un produit, choisies sur le téléphone selon sa catégorie ou son nom. */
import { famillesPour } from "@/lib/restes";
import { useT } from "@/lib/langue";

export function IdeesRestes({ libelle, categories }: { libelle: string; categories?: string[] }) {
  const t = useT();
  const familles = famillesPour({ libelle, categories });
  const idees = [...new Set(familles.flatMap((f) => f.idees))].slice(0, 5);
  const astuce = familles.find((f) => f.conserver)?.conserver;
  return (
    <div className="mt-2 rounded-2xl bg-accent-doux/60 p-3 text-sm">
      <ul className="list-disc space-y-1 ps-5">
        {idees.map((i) => (
          <li key={i}>{t(i)}</li>
        ))}
      </ul>
      {astuce && <p className="mt-2 text-xs text-doux">{t("Astuce : {astuce}", { astuce: t(astuce) })}</p>}
    </div>
  );
}
