"use client";
/** Contenu de la page « À propos » (traduit côté client). */
import { EnTetePage } from "./EnTetePage";
import { Section } from "./Section";
import { Database, HandHeart, Heart, ShieldCheck, Stethoscope } from "lucide-react";
import { useT } from "@/lib/langue";

const lien = "font-semibold text-accent underline underline-offset-2";

export function APropos() {
  const t = useT();
  return (
    <div className="space-y-3 px-3">
      <EnTetePage titre={t("À propos")} retour />

      <div className="aurore rounded-[28px] p-6 text-white shadow-douce">
        <p className="text-sm font-semibold uppercase tracking-wider opacity-85">{t("Une appli Code Commun")}</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight">
          <bdi>Courses +</bdi>
        </h2>
        <p className="mt-2 max-w-md text-white/90">{t("Scanner un produit et comprendre en 3 secondes ce qu'il contient. Gratuit, complet, sans compte, sans publicité, sans traqueur.")}</p>
      </div>

      <Section titre={t("Notre mission")} id="mission" icone={<Heart aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>{t("Dans un rayon de supermarché, Courses + affiche en un coup d'œil le Nutri-Score, le degré de transformation (NOVA), l'impact environnemental (Green-Score), les additifs et les allergènes, puis propose des produits mieux notés dans le même rayon.")}</p>
          <p>{t("Courses + fait partie de")}{" "}<strong>{t("Code Commun")}</strong>{t(", l'encyclopédie libre des applications : des applis gratuites, sans publicité ni pistage, créées par la communauté. Toutes les fonctions sont gratuites, sans abonnement.")}</p>
        </div>
      </Section>

      <Section titre={t("D'où viennent les données ?")} id="sources" icone={<Database aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>{t("Toutes les informations produit viennent d'")}<a className={lien} href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">{t("Open Food Facts")}</a>{t(", une base de données libre et collaborative, construite par des dizaines de milliers de bénévoles. La base est publiée sous licence")}{" "}<abbr title={t("Open Database License")}>{t("ODbL")}</abbr>{t(", les photos sous licence CC-BY-SA.")}</p>
          <p>{t("Pour les cosmétiques, les fiches viennent d'")}<a className={lien} href="https://world.openbeautyfacts.org" target="_blank" rel="noreferrer">{t("Open Beauty Facts")}</a>{t(", la base sœur d'Open Food Facts (mêmes licences). Les parfums allergisants signalés sont les 26 que le règlement européen sur les cosmétiques oblige à nommer.")}</p>
          <p>{t("Les prix affichés sur les fiches viennent d'")}<a className={lien} href="https://prices.openfoodfacts.org/" target="_blank" rel="noreferrer">{t("Open Prices")}</a>{t(", où chacun peut photographier une étiquette de rayon ou un ticket. Courses + les lit sans demander votre position.")}</p>
          <p>{t("Les informations sur les additifs (fonction, évaluation de l'Autorité européenne de sécurité des aliments) sont celles qu'Open Food Facts publie ; nous les citons sans y ajouter de note « maison ». Les repères faible / modéré / élevé suivent les seuils officiels de l'étiquetage nutritionnel britannique, utilisés par Open Food Facts.")}</p>
          <p>{t("Chaque fiche indique la date de sa dernière mise à jour. Les données peuvent être incomplètes ou contenir des erreurs : quand une information manque, l'appli le dit clairement.")}</p>
        </div>
      </Section>

      <Section titre={t("Vie privée")} id="vie-privee" icone={<ShieldCheck aria-hidden className="size-5 text-accent" />}>
        <ul className="list-disc space-y-1.5 ps-5 leading-relaxed">
          <li>{t("Aucun compte, aucun cookie, aucun outil de mesure d'audience, aucune publicité.")}</li>
          <li>{t("Vos critères, votre historique, vos favoris, votre liste de courses et vos dates de péremption sont enregistrés")}{" "}
            <strong>{t("uniquement sur votre téléphone")}</strong>{t(". Les alertes sont calculées sur le téléphone : aucun serveur ne connaît le contenu de votre placard. Vos critères ne sont jamais envoyés : les alternatives sont triées sur l'appareil.")}</li>
          <li>{t("Pour afficher une fiche, le code-barres passe par notre serveur, qui interroge Open Food Facts et garde la réponse en cache. Les codes scannés ne sont ni enregistrés par l'appli ni associés à une personne. Comme tout site web, l'hébergeur (Vercel) peut conserver brièvement des journaux techniques.")}</li>
          <li>{t("Les photos des produits sont chargées directement depuis les serveurs d'Open Food Facts et d'Open Beauty Facts.")}</li>
          <li>{t("La caméra ne sert qu'à lire les codes-barres, sur votre téléphone ; aucune image n'est envoyée.")}</li>
        </ul>
      </Section>

      <Section titre={t("Santé : ce que l'appli fait et ne fait pas")} id="sante" icone={<Stethoscope aria-hidden className="size-5 text-accent" />}>
        <p className="leading-relaxed">{t("Courses + informe, il ne juge pas et ne remplace pas un avis médical. Aucune promesse santé n'est faite.")}{" "}
          <strong>{t("En cas d'allergie, l'étiquette du produit fait foi")}</strong>{" "}{t(": les recettes changent, et la base peut avoir un temps de retard.")}</p>
      </Section>

      <Section titre={t("Contribuer à Open Food Facts")} id="contribuer" icone={<HandHeart aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>{t("Un produit inconnu ou une fiche incomplète ? En deux minutes, vous pouvez l'ajouter ou la compléter : quelques photos (face avant, ingrédients, tableau nutritionnel) suffisent. Chaque contribution profite à toutes les personnes qui scanneront ce produit, dans Courses + comme dans les autres applis libres.")}</p>
          <ul className="list-disc space-y-1 ps-5">
            <li>
              <a className={lien} href="https://fr.openfoodfacts.org/contribuer" target="_blank" rel="noreferrer">{t("Comment contribuer")}</a>
            </li>
            <li>
              <a className={lien} href="https://world.openfoodfacts.org/open-food-facts-mobile-app" target="_blank" rel="noreferrer">{t("L'appli officielle Open Food Facts (pour ajouter des photos)")}</a>
            </li>
          </ul>
        </div>
      </Section>
    </div>
  );
}
