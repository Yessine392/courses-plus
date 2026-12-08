import type { Metadata } from "next";
import { EnTetePage } from "@/components/EnTetePage";
import { Section } from "@/components/Section";
import { Database, HandHeart, Heart, ShieldCheck, Stethoscope } from "lucide-react";

export const metadata: Metadata = {
  title: "À propos",
  description: "Mission, sources de données, vie privée et contribution à Open Food Facts.",
};

const lien = "font-semibold text-accent underline underline-offset-2";

export default function APropos() {
  return (
    <div className="space-y-3 px-3">
      <EnTetePage titre="À propos" retour />

      <div className="aurore rounded-[28px] p-6 text-white shadow-douce">
        <p className="text-sm font-semibold uppercase tracking-wider opacity-85">Une appli Code Commun</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Courses +</h2>
        <p className="mt-2 max-w-md text-white/90">
          Scanner un produit et comprendre en 3 secondes ce qu&apos;il contient. Gratuit, complet, sans compte, sans publicité, sans
          traqueur.
        </p>
      </div>

      <Section titre="Notre mission" id="mission" icone={<Heart aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>
            Dans un rayon de supermarché, Courses + affiche en un coup d&apos;œil le Nutri-Score, le degré de transformation (NOVA),
            l&apos;impact environnemental (Green-Score), les additifs et les allergènes, puis propose des produits mieux notés dans le
            même rayon.
          </p>
          <p>
            Courses + fait partie de <strong>Code Commun</strong>, l&apos;encyclopédie libre des applications : des applis gratuites,
            sans publicité ni pistage, créées par la communauté. Toutes les fonctions sont gratuites, sans abonnement.
          </p>
        </div>
      </Section>

      <Section titre="D'où viennent les données ?" id="sources" icone={<Database aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>
            Toutes les informations produit viennent d&apos;
            <a className={lien} href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
              Open Food Facts
            </a>
            , une base de données libre et collaborative, construite par des dizaines de milliers de bénévoles. La base est publiée
            sous licence <abbr title="Open Database License">ODbL</abbr>, les photos sous licence CC-BY-SA.
          </p>
          <p>
            Pour les cosmétiques, les fiches viennent d&apos;
            <a className={lien} href="https://world.openbeautyfacts.org" target="_blank" rel="noreferrer">
              Open Beauty Facts
            </a>
            , la base sœur d&apos;Open Food Facts (mêmes licences). Les parfums allergisants signalés sont les 26 que le règlement
            européen sur les cosmétiques oblige à nommer.
          </p>
          <p>
            Les prix affichés sur les fiches viennent d&apos;
            <a className={lien} href="https://prices.openfoodfacts.org/" target="_blank" rel="noreferrer">
              Open Prices
            </a>
            , où chacun peut photographier une étiquette de rayon ou un ticket. Courses + les lit sans demander votre position.
          </p>
          <p>
            Les informations sur les additifs (fonction, évaluation de l&apos;Autorité européenne de sécurité des aliments) sont celles
            qu&apos;Open Food Facts publie ; nous les citons sans y ajouter de note « maison ». Les repères faible / modéré / élevé
            suivent les seuils officiels de l&apos;étiquetage nutritionnel britannique, utilisés par Open Food Facts.
          </p>
          <p>
            Chaque fiche indique la date de sa dernière mise à jour. Les données peuvent être incomplètes ou contenir des erreurs :
            quand une information manque, l&apos;appli le dit clairement.
          </p>
        </div>
      </Section>

      <Section titre="Vie privée" id="vie-privee" icone={<ShieldCheck aria-hidden className="size-5 text-accent" />}>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          <li>Aucun compte, aucun cookie, aucun outil de mesure d&apos;audience, aucune publicité.</li>
          <li>
            Vos critères, votre historique, vos favoris, votre liste de courses et vos dates de péremption sont enregistrés{" "}
            <strong>uniquement sur votre téléphone</strong>. Les alertes sont calculées sur le téléphone : aucun serveur ne connaît le
            contenu de votre placard. Vos critères ne sont jamais envoyés : les alternatives sont triées sur l&apos;appareil.
          </li>
          <li>
            Pour afficher une fiche, le code-barres passe par notre serveur, qui interroge Open Food Facts et garde la réponse en
            cache. Les codes scannés ne sont ni enregistrés par l&apos;appli ni associés à une personne. Comme tout site web,
            l&apos;hébergeur (Vercel) peut conserver brièvement des journaux techniques.
          </li>
          <li>Les photos des produits sont chargées directement depuis les serveurs d&apos;Open Food Facts et d&apos;Open Beauty Facts.</li>
          <li>La caméra ne sert qu&apos;à lire les codes-barres, sur votre téléphone ; aucune image n&apos;est envoyée.</li>
        </ul>
      </Section>

      <Section titre="Santé : ce que l'appli fait et ne fait pas" id="sante" icone={<Stethoscope aria-hidden className="size-5 text-accent" />}>
        <p className="leading-relaxed">
          Courses + informe, il ne juge pas et ne remplace pas un avis médical. Aucune promesse santé n&apos;est faite.{" "}
          <strong>En cas d&apos;allergie, l&apos;étiquette du produit fait foi</strong> : les recettes changent, et la base peut avoir
          un temps de retard.
        </p>
      </Section>

      <Section titre="Contribuer à Open Food Facts" id="contribuer" icone={<HandHeart aria-hidden className="size-5 text-accent" />}>
        <div className="space-y-2 leading-relaxed">
          <p>
            Un produit inconnu ou une fiche incomplète ? En deux minutes, vous pouvez l&apos;ajouter ou la compléter : quelques photos
            (face avant, ingrédients, tableau nutritionnel) suffisent. Chaque contribution profite à toutes les personnes qui scanneront
            ce produit, dans Courses + comme dans les autres applis libres.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <a className={lien} href="https://fr.openfoodfacts.org/contribuer" target="_blank" rel="noreferrer">
                Comment contribuer
              </a>
            </li>
            <li>
              <a className={lien} href="https://world.openfoodfacts.org/open-food-facts-mobile-app" target="_blank" rel="noreferrer">
                L&apos;appli officielle Open Food Facts (pour ajouter des photos)
              </a>
            </li>
          </ul>
        </div>
      </Section>
    </div>
  );
}
