/** Idées pour finir un produit, choisies sur le téléphone selon sa catégorie ou son nom. */
import { famillesPour } from "@/lib/restes";

export function IdeesRestes({ libelle, categories }: { libelle: string; categories?: string[] }) {
  const familles = famillesPour({ libelle, categories });
  const idees = [...new Set(familles.flatMap((f) => f.idees))].slice(0, 5);
  const astuce = familles.find((f) => f.conserver)?.conserver;
  return (
    <div className="mt-2 rounded-2xl bg-accent-doux/60 p-3 text-sm">
      <ul className="list-disc space-y-1 pl-5">
        {idees.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      {astuce && <p className="mt-2 text-xs text-doux">Astuce : {astuce}</p>}
    </div>
  );
}
