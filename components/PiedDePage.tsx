import Link from "next/link";

/** Mention obligatoire en pied de l'appli. */
export function PiedDePage() {
  return (
    <footer className="mx-auto max-w-3xl px-5 pb-36 pt-6 text-center text-xs leading-relaxed text-doux">
      <p>
        Courses + est une application gratuite de Code Commun, sans publicité ni pistage. Données :{" "}
        <a href="https://world.openfoodfacts.org" className="underline underline-offset-2" target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{" "}
        (licence ODbL), une base libre construite par ses contributeurs.
      </p>
      <p className="mt-2">
        <Link href="/a-propos" className="underline underline-offset-2">
          À propos, vie privée et sources
        </Link>
      </p>
    </footer>
  );
}
