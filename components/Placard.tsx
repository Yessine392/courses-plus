"use client";
/**
 * Placard : produits avec leur date de péremption, les plus urgents d'abord,
 * des idées pour les finir, et les alertes (notification, agenda).
 * Tout reste sur le téléphone.
 */
import { useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { Bell, BellRing, CalendarPlus, Check, ChefHat, Plus, Refrigerator, ScanLine, Trash2 } from "lucide-react";
import { activerNotifications, notificationsPossibles, telechargerIcs, verifierPlacard } from "@/lib/alertes";
import { enregistrerReglagesAlertes, lirePlacard, lireReglagesAlertes, REGLAGES_ALERTES_DEFAUT, terminerPlacard, type ReglagesAlertes } from "@/lib/db";
import { useAujourdhui, useDonneesLocales } from "@/lib/hooks";
import { bilanAntiGaspi, conseilDate, fichierIcs, libelleEcheance, trierParDate, urgence, type EntreePlacard, type Urgence } from "@/lib/peremption";
import { AjoutPlacard } from "./AjoutPlacard";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonPrincipal, classeBoutonSecondaire, EtatMessage } from "./EtatMessage";
import { IdeesRestes } from "./IdeesRestes";
import { ImageProduit } from "./ImageProduit";
import { Section } from "./Section";
import { useT } from "@/lib/langue";
import { fr, pluriel } from "@/lib/i18n";

const abonnementVide = () => () => {};

const dateCourte = (jour: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(new Date(`${jour}T12:00:00`));

// i18n(titre) : titres traduits à l'affichage
const GROUPES: { cle: string; titre: string; urgences: Urgence[] }[] = [
  { cle: "vite", titre: "À finir vite", urgences: ["depasse", "aujourdhui", "bientot"] },
  { cle: "semaine", titre: "Cette semaine", urgences: ["semaine"] },
  { cle: "tard", titre: "Plus tard", urgences: ["plus-tard"] },
];

const STYLE_URGENCE: Record<Urgence, string> = {
  depasse: "bg-alerte-doux text-alerte",
  aujourdhui: "bg-alerte-doux text-alerte",
  bientot: "bg-accent-doux text-accent",
  semaine: "bg-bordure text-texte",
  "plus-tard": "bg-bordure text-doux",
};

export function Placard() {
  const t = useT();
  const { donnees: entrees, pret } = useDonneesLocales(lirePlacard, [] as EntreePlacard[]);
  const { donnees: reglages } = useDonneesLocales(lireReglagesAlertes, REGLAGES_ALERTES_DEFAUT);
  const [ajout, setAjout] = useState(false);
  const aujourdhui = useAujourdhui() ?? "";
  const actifs = trierParDate(entrees.filter((e) => e.etat === "actif"));
  const debutMois = `${aujourdhui.slice(0, 8)}01`;
  const bilan = bilanAntiGaspi(entrees, debutMois);

  return (
    <div className="min-h-[100dvh] px-3">
      <EnTetePage
        titre={t("Placard")}
        droite={
          <button type="button" onClick={() => setAjout(true)} className="aurore grid size-11 place-items-center rounded-full text-white shadow-douce" aria-label={t("Ajouter un produit à la main")}>
            <Plus aria-hidden className="size-6" />
          </button>
        }
      />
      <p className="mb-3 px-1 text-[0.95rem] leading-relaxed text-doux">{t("Notez la date de péremption en scannant vos produits : Courses + vous prévient avant qu'il soit trop tard, avec des idées pour les finir.")}</p>
      {/* Après les courses : scan à la chaîne, la date est demandée après chaque produit. */}
      <Link href="/?rangement" className={`${classeBoutonPrincipal} mb-5 w-full`}>
        <ScanLine aria-hidden className="size-5" /> {t("Ranger mes courses")}
      </Link>

      {!aujourdhui || !pret ? (
        <div aria-busy="true" className="h-48 animate-pulse rounded-[24px] bg-bordure" />
      ) : actifs.length === 0 ? (
        <EtatMessage
          icone={<Refrigerator aria-hidden className="size-8" />}
          titre={t("Aucune date notée pour l'instant")}
          actions={
            <>
              <button type="button" className={classeBoutonSecondaire} onClick={() => setAjout(true)}>
                <Plus aria-hidden className="size-5" />{" "}{t("Ajouter à la main")}</button>
            </>
          }
        >
          {t("Touchez « Ranger mes courses » et scannez vos produits un par un. Les restes faits maison s'ajoutent à la main.")}
        </EtatMessage>
      ) : (
        <div className="space-y-5">
          {GROUPES.map((g) => {
            const liste = actifs.filter((e) => g.urgences.includes(urgence(e, aujourdhui, reglages.delai)));
            if (liste.length === 0) return null;
            return (
              <section key={g.cle} aria-labelledby={`groupe-${g.cle}`}>
                <h2 id={`groupe-${g.cle}`} className="mb-2 px-1 text-sm font-bold uppercase tracking-wide text-doux">
                  {t(g.titre)} ({liste.length})
                </h2>
                <ul className="space-y-2">
                  {liste.map((e) => (
                    <Ligne key={e.id} entree={e} aujourdhui={aujourdhui} delai={reglages.delai} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {(bilan.finis > 0 || bilan.jetes > 0) && (
        <p className="mt-5 rounded-[20px] bg-succes-doux px-4 py-3 text-sm text-succes" role="status">
          {t("Ce mois-ci : {finis}{jetes}.", {
            finis: pluriel(t, bilan.finis, "{n} produit fini à temps", "{n} produits finis à temps"),
            jetes: bilan.jetes > 0 ? `, ${pluriel(t, bilan.jetes, "{n} jeté", "{n} jetés")}` : "",
          })}
        </p>
      )}

      {/* Affiché une fois le placard lu, pour que rien ne se décale pendant le chargement. */}
      {pret && aujourdhui && (
        <div className="mt-6">
          <ReglagesAlertesBloc reglages={reglages} actifs={actifs} />
        </div>
      )}

      <AnimatePresence>{ajout && <AjoutPlacard fermer={() => setAjout(false)} />}</AnimatePresence>
    </div>
  );
}

function Ligne({ entree: e, aujourdhui, delai }: { entree: EntreePlacard; aujourdhui: string; delai: number }) {
  const t = useT();
  const [idees, setIdees] = useState(false);
  const u = urgence(e, aujourdhui, delai);
  const conseil = conseilDate(e, aujourdhui, t);
  const dlcDepassee = e.type === "dlc" && u === "depasse";
  return (
    <li className="rounded-[20px] border border-bordure bg-surface-pleine p-3">
      <div className="flex items-start gap-3">
        {e.code ? <ImageProduit src={e.image ?? null} alt="" taille={44} /> : null}
        <div className="min-w-0 flex-1">
          {e.code ? (
            <Link href={`/produit/${e.code}`} className="block truncate font-semibold">
              {e.libelle}
            </Link>
          ) : (
            <p className="truncate font-semibold">{e.libelle}</p>
          )}
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLE_URGENCE[u]}`}>{libelleEcheance(e, aujourdhui, t)}</span>
            <span className="text-xs text-doux">
              {t(e.type === "dlc" ? "À consommer jusqu'au {date}" : "De préférence avant le {date}", { date: dateCourte(e.date, t.locale) })}
            </span>
          </p>
          {conseil && <p className={`mt-1 text-sm ${dlcDepassee ? "font-semibold text-alerte" : "text-doux"}`}>{conseil}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!dlcDepassee && (
          <button
            type="button"
            onClick={() => setIdees((v) => !v)}
            aria-expanded={idees}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-bordure px-3 text-sm font-medium"
          >
            <ChefHat aria-hidden className="size-4" />{" "}{t("Idées pour le finir")}</button>
        )}
        <button
          type="button"
          onClick={() => void terminerPlacard(e, "consomme")}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-succes-doux px-3 text-sm font-semibold text-succes"
          aria-label={t("{nom} : fini", { nom: e.libelle })}
        >
          <Check aria-hidden className="size-4" />{" "}{t("Fini")}</button>
        <button
          type="button"
          onClick={() => void terminerPlacard(e, "jete")}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-doux hover:bg-bordure"
          aria-label={t("{nom} : jeté", { nom: e.libelle })}
        >
          <Trash2 aria-hidden className="size-4" />{" "}{t("Jeté")}</button>
      </div>
      {idees && !dlcDepassee && <IdeesRestes libelle={e.libelle} categories={e.categories} />}
    </li>
  );
}

function ReglagesAlertesBloc({ reglages, actifs }: { reglages: ReglagesAlertes; actifs: EntreePlacard[] }) {
  const t = useT();
  const [etat, setEtat] = useState<string | null>(null);
  // Lu seulement dans le navigateur (la page est préparée à l'avance sur le serveur).
  const permission = useSyncExternalStore(
    abonnementVide,
    () => (notificationsPossibles() ? Notification.permission : "indisponible"),
    () => "inconnue",
  );
  const possibles = permission !== "indisponible" && permission !== "inconnue";
  const [autoriseesIci, setAutoriseesIci] = useState(false);
  const autorisees = permission === "granted" || autoriseesIci;

  const activer = async () => {
    const r = await activerNotifications();
    if (!r.autorisees) setEtat(fr("Les notifications ne sont pas autorisées. Vous pouvez les activer dans les réglages du navigateur, ou utiliser les rappels d'agenda."));
    else {
      setAutoriseesIci(true);
      setEtat(
        r.arrierePlan
          ? fr("C'est activé : vous serez prévenu même quand l'appli est fermée.")
          : fr("C'est activé : vous serez prévenu en ouvrant l'appli. Pour être prévenu à coup sûr, ajoutez aussi les rappels à votre agenda."),
      );
      await verifierPlacard(t);
    }
  };

  return (
    <Section titre={t("Alertes")} id="titre-alertes" icone={<Bell aria-hidden className="size-5 text-accent" />}>
      <label htmlFor="delai-alerte" className="text-sm">{t("Me prévenir")}</label>
      <select
        id="delai-alerte"
        value={reglages.delai}
        onChange={(ev) => void enregistrerReglagesAlertes({ ...reglages, delai: Number(ev.target.value) })}
        className="ms-2 min-h-11 rounded-[14px] border border-bordure bg-surface-pleine px-3 text-sm font-semibold"
      >
        <option value={0}>{t("le jour même")}</option>
        <option value={1}>{t("1 jour avant")}</option>
        <option value={2}>{t("2 jours avant")}</option>
        <option value={3}>{t("3 jours avant")}</option>
      </select>

      <div className="mt-4 grid gap-2">
        {possibles && !autorisees && (
          <button type="button" className={classeBoutonSecondaire} onClick={() => void activer()}>
            <BellRing aria-hidden className="size-5" />{" "}{t("Activer les notifications")}</button>
        )}
        {autorisees && <p className="text-sm text-succes">{t("Notifications activées sur ce téléphone.")}</p>}
        {actifs.length > 0 && (
          <button type="button" className={classeBoutonSecondaire} onClick={() => telechargerIcs(fichierIcs(actifs, t))}>
            <CalendarPlus aria-hidden className="size-5" /> {t("Ajouter les rappels à mon agenda ({n})", { n: actifs.length })}
          </button>
        )}
      </div>
      {etat && (
        <p className="mt-3 text-sm text-doux" role="status">
          {t(etat)}
        </p>
      )}
      <p className="mt-3 text-xs text-doux">{t("Sur iPhone, les notifications demandent d'installer l'appli sur l'écran d'accueil. Les rappels d'agenda fonctionnent partout, sans compte : ils sont créés sur ce téléphone.")}</p>
    </Section>
  );
}
