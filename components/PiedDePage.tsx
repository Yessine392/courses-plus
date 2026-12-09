"use client";
import Link from "next/link";
import { useT } from "@/lib/langue";

/** Mention obligatoire en pied de l'appli. */
export function PiedDePage() {
  const t = useT();
  return (
    <footer className="mx-auto max-w-3xl px-5 pb-36 pt-6 text-center text-xs leading-relaxed text-doux">
      <p>{t("Courses + est une application gratuite de Code Commun, sans publicité ni pistage. Données :")}{" "}
        <a href="https://world.openfoodfacts.org" className="underline underline-offset-2" target="_blank" rel="noreferrer">{t("Open Food Facts")}</a>{" "}{t("(licence ODbL), une base libre construite par ses contributeurs.")}</p>
      <p className="mt-2">
        <Link href="/a-propos" className="underline underline-offset-2">{t("À propos, vie privée et sources")}</Link>
      </p>
    </footer>
  );
}
