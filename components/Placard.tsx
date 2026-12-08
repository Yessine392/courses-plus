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

const abonnementVide = () => () => {};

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
        titre="Placard"
        droite={
          <button type="button" onClick={() => setAjout(true)} className="aurore grid size-11 place-items-center rounded-full text-white shadow-douce" aria-label="Ajouter un produit à la main">
            <Plus aria-hidden className="size-6" />
          </button>
        }
      />
      <p className="mb-4 px-1 text-[0.95rem] leading-relaxed text-doux">
        Notez la date de péremption en scannant vos produits : Courses + vous prévient avant qu&apos;il soit trop tard, avec des idées pour les finir.
      </p>

      {!aujourdhui || !pret ? (
        <div aria-busy="true" className="h-48 animate-pulse rounded-[24px] bg-bordure" />
      ) : actifs.length === 0 ? (
        <EtatMessage
          icone={<Refrigerator aria-hidden className="size-8" />}
          titre="Aucune date notée pour l'instant"
          actions={
            <>
              <Link href="/" className={classeBoutonPrincipal}>
                <ScanLine aria-hidden className="size-5" /> Scanner un produit
              </Link>
              <button type="button" className={classeBoutonSecondaire} onClick={() => setAjout(true)}>
                <Plus aria-hidden className="size-5" /> Ajouter à la main
              </button>
            </>
          }
        >
          Après un scan, touchez « Date de péremption ». Les restes faits maison s&apos;ajoutent à la main.
        </EtatMessage>
      ) : (
        <div className="space-y-5">
          {GROUPES.map((g) => {
            const liste = actifs.filter((e) => g.urgences.includes(urgence(e, aujourdhui, reglages.delai)));
            if (liste.length === 0) return null;
            return (
              <section key={g.cle} aria-labelledby={`groupe-${g.cle}`}>
                <h2 id={`groupe-${g.cle}`} className="mb-2 px-1 text-sm font-bold uppercase tracking-wide text-doux">
                  {g.titre} ({liste.length})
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
          Ce mois-ci : {bilan.finis} produit{bilan.finis > 1 ? "s" : ""} fini{bilan.finis > 1 ? "s" : ""} à temps
          {bilan.jetes > 0 ? `, ${bilan.jetes} jeté${bilan.jetes > 1 ? "s" : ""}` : ""}.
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
  const [idees, setIdees] = useState(false);
  const u = urgence(e, aujourdhui, delai);
  const conseil = conseilDate(e, aujourdhui);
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
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLE_URGENCE[u]}`}>{libelleEcheance(e, aujourdhui)}</span>
            <span className="text-xs text-doux">
              {e.type === "dlc" ? "À consommer jusqu'au" : "De préférence avant le"} {e.date.split("-").reverse().join("/")}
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
            <ChefHat aria-hidden className="size-4" /> Idées pour le finir
          </button>
        )}
        <button
          type="button"
          onClick={() => void terminerPlacard(e, "consomme")}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-succes-doux px-3 text-sm font-semibold text-succes"
          aria-label={`${e.libelle} : fini`}
        >
          <Check aria-hidden className="size-4" /> Fini
        </button>
        <button
          type="button"
          onClick={() => void terminerPlacard(e, "jete")}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-doux hover:bg-bordure"
          aria-label={`${e.libelle} : jeté`}
        >
          <Trash2 aria-hidden className="size-4" /> Jeté
        </button>
      </div>
      {idees && !dlcDepassee && <IdeesRestes libelle={e.libelle} categories={e.categories} />}
    </li>
  );
}

function ReglagesAlertesBloc({ reglages, actifs }: { reglages: ReglagesAlertes; actifs: EntreePlacard[] }) {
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
    if (!r.autorisees) setEtat("Les notifications ne sont pas autorisées. Vous pouvez les activer dans les réglages du navigateur, ou utiliser les rappels d'agenda.");
    else {
      setAutoriseesIci(true);
      setEtat(
        r.arrierePlan
          ? "C'est activé : vous serez prévenu même quand l'appli est fermée."
          : "C'est activé : vous serez prévenu en ouvrant l'appli. Pour être prévenu à coup sûr, ajoutez aussi les rappels à votre agenda.",
      );
      await verifierPlacard();
    }
  };

  return (
    <Section titre="Alertes" id="titre-alertes" icone={<Bell aria-hidden className="size-5 text-accent" />}>
      <label htmlFor="delai-alerte" className="text-sm">
        Me prévenir
      </label>
      <select
        id="delai-alerte"
        value={reglages.delai}
        onChange={(ev) => void enregistrerReglagesAlertes({ ...reglages, delai: Number(ev.target.value) })}
        className="ml-2 min-h-11 rounded-[14px] border border-bordure bg-surface-pleine px-3 text-sm font-semibold"
      >
        <option value={0}>le jour même</option>
        <option value={1}>1 jour avant</option>
        <option value={2}>2 jours avant</option>
        <option value={3}>3 jours avant</option>
      </select>

      <div className="mt-4 grid gap-2">
        {possibles && !autorisees && (
          <button type="button" className={classeBoutonSecondaire} onClick={() => void activer()}>
            <BellRing aria-hidden className="size-5" /> Activer les notifications
          </button>
        )}
        {autorisees && <p className="text-sm text-succes">Notifications activées sur ce téléphone.</p>}
        {actifs.length > 0 && (
          <button type="button" className={classeBoutonSecondaire} onClick={() => telechargerIcs(fichierIcs(actifs))}>
            <CalendarPlus aria-hidden className="size-5" /> Ajouter les rappels à mon agenda ({actifs.length})
          </button>
        )}
      </div>
      {etat && (
        <p className="mt-3 text-sm text-doux" role="status">
          {etat}
        </p>
      )}
      <p className="mt-3 text-xs text-doux">
        Sur iPhone, les notifications demandent d&apos;installer l&apos;appli sur l&apos;écran d&apos;accueil. Les rappels d&apos;agenda fonctionnent partout, sans
        compte : ils sont créés sur ce téléphone.
      </p>
    </Section>
  );
}
