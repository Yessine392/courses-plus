"use client";
/**
 * Écran de scan immersif : caméra plein écran, viseur animé, lueur à la
 * détection, carte résultat. La caméra démarre dès l'ouverture (après
 * autorisation) et le moteur de détection se charge en parallèle.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence } from "motion/react";
import { CameraOff, Check, Flashlight, FlashlightOff, Info, Keyboard, Lock, RefreshCw, VideoOff } from "lucide-react";
import { chargerProduit } from "@/lib/api";
import { ajouterHistorique, rapprocherDeLaListe } from "@/lib/db";
import { chargerCriteres } from "@/lib/preferences";
import { preparerAudio, signalerDetection } from "@/lib/retour";
import {
  arreterCamera,
  cameraPresente,
  demarrerCamera,
  lampeDisponible,
  lancerDetection,
  obtenirDetecteur,
  ProblemeCamera,
  reglerLampe,
  type ErreurCamera,
} from "@/lib/scanner";
import type { EtatCarte } from "./CarteResultat";
import type { ProduitAPlacer } from "./AjoutPlacard";
import { classeBoutonPrincipal, classeBoutonSecondaire } from "./EtatMessage";
import { useT } from "@/lib/langue";
import { nomDansLaLangue, pluriel } from "@/lib/i18n";

// La carte résultat et la saisie manuelle ne sont chargées qu'après le premier
// affichage (ou au premier scan) : l'écran de scan s'affiche plus vite.
const chargerCarte = () => import("./CarteResultat").then((mod) => mod.CarteResultat);
const chargerSaisie = () => import("./SaisieManuelle").then((mod) => mod.SaisieManuelle);
const CarteResultat = dynamic(chargerCarte, { ssr: false });
// Mode « ranger mes courses » : la fenêtre de date s'ouvre directement après chaque scan.
const AjoutPlacard = dynamic(() => import("./AjoutPlacard").then((mod) => mod.AjoutPlacard), { ssr: false });
const SaisieManuelle = dynamic(chargerSaisie, { ssr: false });

/** Précharge les panneaux quand le navigateur est inactif. */
function prechargerPanneaux() {
  const lancer = () => void Promise.all([chargerCarte(), chargerSaisie()]).catch(() => undefined);
  if ("requestIdleCallback" in window) requestIdleCallback(lancer, { timeout: 4000 });
  else setTimeout(lancer, 1500);
}

const abonnementVide = () => () => {};

type EtatCamera = "demarrage" | "active" | ErreurCamera;

// i18n(titre,texte) : textes traduits à l'affichage
const MESSAGES_CAMERA: Record<ErreurCamera, { titre: string; texte: string; Icone: typeof CameraOff }> = {
  refusee: {
    titre: "La caméra n'est pas autorisée",
    texte: "Autorisez la caméra via l'icône à côté de l'adresse. Ou saisissez le code à la main.",
    Icone: CameraOff,
  },
  absente: {
    titre: "Aucune caméra trouvée",
    texte: "Saisissez le code-barres à la main : c'est tout aussi rapide.",
    Icone: VideoOff,
  },
  occupee: {
    titre: "La caméra est déjà utilisée",
    texte: "Une autre application l'utilise. Fermez-la puis réessayez.",
    Icone: VideoOff,
  },
  "non-securise": {
    titre: "Connexion non sécurisée",
    texte: "La caméra ne fonctionne qu'en https. Ouvrez l'adresse sécurisée.",
    Icone: Lock,
  },
  erreur: {
    titre: "La caméra n'a pas pu démarrer",
    texte: "Réessayez, ou saisissez le code à la main.",
    Icone: CameraOff,
  },
};

export function EcranScan() {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const flux = useRef<MediaStream | null>(null);
  const arretDetection = useRef<(() => void) | null>(null);
  const enPause = useRef(false);

  const [camera, setCamera] = useState<EtatCamera>("demarrage");
  const [lampe, setLampe] = useState<{ dispo: boolean; allumee: boolean }>({ dispo: false, allumee: false });
  const [lueur, setLueur] = useState(0); // incrémenté à chaque détection
  const [resultat, setResultat] = useState<EtatCarte | null>(null);
  const [saisie, setSaisie] = useState(false);
  // Vrai seulement après l'hydratation (évite un écart entre serveur et navigateur).
  const portail = useSyncExternalStore(abonnementVide, () => true, () => false);
  // /?rangement : on scanne les produits un par un pour noter leur date de péremption.
  const rangement = useSyncExternalStore(abonnementVide, () => new URLSearchParams(window.location.search).has("rangement"), () => false);
  const [aPlacer, setAPlacer] = useState<{ produit?: ProduitAPlacer } | null>(null);
  const [ranges, setRanges] = useState(0);
  // Lus par la détection sans la redémarrer (la caméra ne doit pas se rouvrir quand la langue arrive).
  const contexte = useRef({ rangement, t });
  useEffect(() => {
    contexte.current = { rangement, t };
  }, [rangement, t]);

  /** Recherche un code et affiche la carte. */
  const rechercher = useCallback(async (code: string) => {
    enPause.current = true;
    const { rangement, t } = contexte.current;
    if (rangement) {
      const r = await chargerProduit(code);
      if (r.etat === "trouve") {
        if (!r.depuisCache) void ajouterHistorique(r.produit).catch(() => undefined);
        const p = r.produit;
        setAPlacer({ produit: { libelle: nomDansLaLangue(p, t) ?? t("Produit {code}", { code }), code, image: p.imagePetite, categories: p.categories } });
      } else {
        setAPlacer({}); // produit inconnu ou hors ligne : on écrit son nom à la main
      }
      return;
    }
    setResultat({ etat: "chargement", code });
    const r = await chargerProduit(code);
    if (r.etat !== "trouve") return setResultat(r);
    // En magasin : coche l'article de la liste qui a le même code-barres, ou propose le plus proche.
    const liste = await rapprocherDeLaListe(r.produit).catch(() => null);
    setResultat({ ...r, liste });
    if (!r.depuisCache) void ajouterHistorique(r.produit).catch(() => undefined);
  }, []);

  const surCode = useCallback(
    (code: string) => {
      if (enPause.current) return;
      signalerDetection(chargerCriteres());
      setLueur((n) => n + 1);
      void rechercher(code);
    },
    [rechercher],
  );

  const demarrer = useCallback(async () => {
    if (!video.current) return;
    setCamera("demarrage");
    try {
      // Pas de caméra du tout : inutile de charger le moteur de détection.
      if (!(await cameraPresente())) throw new ProblemeCamera("absente");
      // Le moteur de détection se charge pendant que la caméra s'ouvre.
      const detecteurPromesse = obtenirDetecteur();
      detecteurPromesse.catch(() => undefined);
      flux.current = await demarrerCamera(video.current);
      setCamera("active");
      setLampe({ dispo: lampeDisponible(flux.current), allumee: false });
      const detecteur = await detecteurPromesse;
      arretDetection.current?.();
      arretDetection.current = lancerDetection(video.current, detecteur, surCode);
    } catch (e) {
      setCamera(e instanceof ProblemeCamera ? e.type : "erreur");
    }
  }, [surCode]);

  const arreter = useCallback(() => {
    arretDetection.current?.();
    arretDetection.current = null;
    arreterCamera(flux.current);
    flux.current = null;
  }, []);

  useEffect(() => {
    // Démarrage asynchrone de la caméra (le setState a lieu après l'ouverture du flux).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void demarrer();
    prechargerPanneaux();
    // On coupe la caméra quand l'appli passe en arrière-plan (batterie, vie privée).
    const visibilite = () => {
      if (document.hidden) arreter();
      else if (!flux.current) void demarrer();
    };
    document.addEventListener("visibilitychange", visibilite);
    return () => {
      document.removeEventListener("visibilitychange", visibilite);
      arreter();
    };
  }, [demarrer, arreter]);

  const fermerRangement = () => {
    setAPlacer(null);
    setTimeout(() => (enPause.current = false), 600);
  };

  const fermerCarte = () => {
    setResultat(null);
    // Petit délai pour ne pas relire aussitôt le même code.
    setTimeout(() => (enPause.current = false), 600);
  };

  const basculerLampe = async () => {
    const allumee = !lampe.allumee;
    await reglerLampe(flux.current, allumee);
    setLampe({ ...lampe, allumee });
  };

  const erreur = camera !== "demarrage" && camera !== "active" ? MESSAGES_CAMERA[camera] : null;

  return (
    <div className="ecran-scan fixed inset-0 z-0 overflow-hidden bg-[#03060c] text-white" onPointerDown={preparerAudio}>
      <h1 className="sr-only">{t("Scanner un produit")}</h1>
      <video
        ref={video}
        className="absolute inset-0 size-full object-cover"
        playsInline
        muted
        autoPlay
        aria-label={t("Image de la caméra")}
      />
      {/* Voile dégradé pour la lisibilité des contrôles */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/60" />

      {/* Barre du haut */}
      <div className="pt-securite absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4">
        {rangement ? (
          <Link href="/placard" className="aurore flex min-h-11 items-center gap-2 rounded-full px-4 py-2 font-semibold shadow-douce">
            <Check aria-hidden className="size-5" />
            {ranges > 0 ? pluriel(t, ranges, "Terminer ({n} rangé)", "Terminer ({n} rangés)") : t("Terminer le rangement")}
          </Link>
        ) : (
          <Link href="/a-propos" className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-2 backdrop-blur-xl" aria-label={t("Courses +, à propos")}>
            <span className="aurore grid size-7 place-items-center rounded-lg text-sm font-black">+</span>
            <span className="font-bold tracking-tight" dir="ltr">Courses +</span>
            <Info aria-hidden className="size-4 opacity-70" />
          </Link>
        )}
        <div className="flex gap-2">
          {lampe.dispo && (
            <button
              type="button"
              onClick={basculerLampe}
              aria-pressed={lampe.allumee}
              aria-label={lampe.allumee ? t("Éteindre la lampe") : t("Allumer la lampe")}
              className="grid size-12 place-items-center rounded-full bg-black/55 backdrop-blur-xl"
            >
              {lampe.allumee ? <FlashlightOff aria-hidden className="size-5" /> : <Flashlight aria-hidden className="size-5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              enPause.current = true;
              setSaisie(true);
            }}
            aria-label={t("Saisir le code-barres à la main")}
            className="grid size-12 place-items-center rounded-full bg-black/55 backdrop-blur-xl"
          >
            <Keyboard aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      {/* Viseur */}
      {!erreur && (
        <div className={`absolute inset-0 flex flex-col items-center justify-center px-8 pb-24 transition-opacity duration-300 ${resultat || saisie ? "opacity-0" : ""}`} aria-hidden={Boolean(resultat || saisie)}>
          <div className="relative aspect-[1.6] w-full max-w-sm">
            {/* Lueur aurore à la détection */}
            {lueur > 0 && <span key={lueur} aria-hidden className="lueur-detection absolute -inset-6 rounded-[36px]" />}
            {/* Coins du cadre */}
            {["left-0 top-0 border-l-4 border-t-4 rounded-tl-[28px]", "right-0 top-0 border-r-4 border-t-4 rounded-tr-[28px]", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[28px]", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[28px]"].map((c) => (
              <span key={c} aria-hidden className={`absolute size-12 border-white/90 ${c}`} />
            ))}
            {/* Ligne de visée */}
            <div aria-hidden className="absolute inset-x-6 top-1/2 h-0.5 -translate-y-1/2">
              <div className="ligne-viseur h-full rounded-full bg-gradient-to-r from-transparent via-[#4fd1c5] to-transparent shadow-[0_0_16px_2px_rgba(79,209,197,.7)]" />
            </div>
          </div>
          <p className="mt-8 max-w-xs rounded-3xl bg-black/55 px-5 py-3 text-center leading-snug backdrop-blur-xl">
            <span className="font-semibold" aria-live="polite">
              {camera === "demarrage" ? t("Ouverture de la caméra…") : t("Placez le code-barres dans le cadre")}
            </span>
            <br />
            <span className="text-sm text-white/80">
              {rangement
                ? t("Rangement des courses : scannez chaque produit pour noter sa date de péremption.")
                : t("Nutri-Score, additifs et allergènes en quelques secondes.")}
            </span>
          </p>
        </div>
      )}

      {/* Caméra indisponible : message humain + actions */}
      {erreur && (
        <div className="absolute inset-0 flex items-center justify-center bg-fond px-6 text-texte">
          <div className="flex max-w-sm flex-col items-center text-center">
            <div className="mb-4 grid size-16 place-items-center rounded-[22px] bg-accent-doux text-accent">
              <erreur.Icone aria-hidden className="size-8" />
            </div>
            <h2 className="text-lg font-bold">{t(erreur.titre)}</h2>
            {/* Une phrase par paragraphe : plus facile à lire d'un coup d'œil. */}
            {t(erreur.texte).split(/(?<=\.) /).map((phrase) => (
              <p key={phrase} className="mt-1.5 text-sm text-doux">
                {phrase}
              </p>
            ))}
            <div className="mt-6 flex w-full flex-col gap-2">
              <button type="button" className={classeBoutonPrincipal} onClick={() => setSaisie(true)}>
                <Keyboard aria-hidden className="size-5" />{" "}{t("Saisir le code")}</button>
              {camera !== "absente" && (
                <button type="button" className={classeBoutonSecondaire} onClick={() => void demarrer()}>
                  <RefreshCw aria-hidden className="size-5" />{" "}{t("Réessayer")}</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Les panneaux sont rendus dans <body> pour passer au-dessus de la navigation basse. */}
      {portail &&
        createPortal(
          <>
      <AnimatePresence>
              {saisie && (
                <SaisieManuelle
                  fermer={() => {
                    setSaisie(false);
                    if (!resultat) enPause.current = false;
                  }}
                  valider={(code) => {
                    setSaisie(false);
                    void rechercher(code);
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {aPlacer && (
                <AjoutPlacard
                  key="rangement"
                  produit={aPlacer.produit}
                  fermer={fermerRangement}
                  surAjout={() => setRanges((n) => n + 1)}
                  rangement
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {resultat && (
                <CarteResultat
                  key="carte"
                  resultat={resultat}
                  fermer={fermerCarte}
                  reessayer={() => void rechercher(resultat.etat === "trouve" ? resultat.produit.code : resultat.code)}
                />
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </div>
  );
}
