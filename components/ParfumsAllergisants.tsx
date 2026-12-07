/** Cosmétiques : parfums allergisants repérés dans la liste des ingrédients. */
import { parfumsAllergisants } from "@/lib/cosmetiques";

export function ParfumsAllergisants({ ingredients }: { ingredients: string | null }) {
  if (!ingredients) return <p className="text-doux">Impossible de les repérer sans la liste des ingrédients.</p>;
  const trouves = parfumsAllergisants(ingredients);
  return (
    <>
      {trouves.length === 0 ? (
        <p>Aucun des 26 parfums allergisants à déclaration obligatoire n&apos;apparaît dans la liste des ingrédients.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {trouves.map((p) => (
            <li key={p.inci} className="rounded-full bg-alerte-doux px-3 py-1 text-sm font-medium text-alerte">
              {p.nom}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-doux">
        Liste du règlement européen sur les cosmétiques (CE n° 1223/2009). Ces parfums doivent être nommés au-delà d&apos;un seuil, car
        ils peuvent provoquer des allergies de contact.
      </p>
    </>
  );
}
