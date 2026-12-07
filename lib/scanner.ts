/**
 * Caméra et détection de codes-barres.
 *
 * - Android (Chrome, Edge, Samsung Internet) : API native `BarcodeDetector`.
 * - iPhone (Safari), Firefox : ponyfill `barcode-detector`, même API, moteur
 *   ZXing-C++ en WebAssembly. Le fichier .wasm est servi par notre domaine
 *   (/zxing/zxing_reader.wasm) : aucun appel à un CDN tiers.
 */
import { cleGs1Valide } from "./codebarre";

export { cleGs1Valide, nettoyerCode, formatCodeAccepte } from "./codebarre";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"] as const;

/** Sous-ensemble de l'API BarcodeDetector qui nous sert. */
interface Detecteur {
  detect(source: CanvasImageSource): Promise<{ rawValue: string; format: string }[]>;
}

export type ErreurCamera = "refusee" | "absente" | "non-securise" | "occupee" | "erreur";

export class ProblemeCamera extends Error {
  constructor(public type: ErreurCamera) {
    super(type);
  }
}

/**
 * Vrai s'il existe au moins une caméra (ou si on ne peut pas le savoir).
 * Évite de télécharger le moteur de détection sur un ordinateur sans caméra.
 */
export async function cameraPresente(): Promise<boolean> {
  try {
    const appareils = await navigator.mediaDevices?.enumerateDevices?.();
    if (!appareils) return true;
    return appareils.some((a) => a.kind === "videoinput");
  } catch {
    return true;
  }
}

/** Ouvre la caméra arrière et l'affiche dans l'élément vidéo. */
export async function demarrerCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!window.isSecureContext) throw new ProblemeCamera("non-securise");
  if (!navigator.mediaDevices?.getUserMedia) throw new ProblemeCamera("absente");
  let flux: MediaStream;
  try {
    flux = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
  } catch (e) {
    const nom = (e as DOMException)?.name;
    if (nom === "NotAllowedError" || nom === "SecurityError") throw new ProblemeCamera("refusee");
    if (nom === "NotFoundError" || nom === "OverconstrainedError") throw new ProblemeCamera("absente");
    if (nom === "NotReadableError" || nom === "AbortError") throw new ProblemeCamera("occupee");
    throw new ProblemeCamera("erreur");
  }
  video.srcObject = flux;
  video.setAttribute("playsinline", "true"); // indispensable sur iPhone
  video.muted = true;
  await video.play().catch(() => undefined);
  return flux;
}

export function arreterCamera(flux: MediaStream | null) {
  flux?.getTracks().forEach((t) => t.stop());
}

/** La lampe torche est-elle pilotable ? (Android surtout) */
export function lampeDisponible(flux: MediaStream | null): boolean {
  const piste = flux?.getVideoTracks()[0];
  const capacites = piste?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
  return Boolean(capacites?.torch);
}

export async function reglerLampe(flux: MediaStream | null, allumee: boolean) {
  const piste = flux?.getVideoTracks()[0];
  await piste?.applyConstraints({ advanced: [{ torch: allumee } as MediaTrackConstraintSet] }).catch(() => undefined);
}

let detecteurPromesse: Promise<Detecteur> | null = null;

/** Crée (une seule fois) le meilleur détecteur disponible. */
export function obtenirDetecteur(): Promise<Detecteur> {
  if (!detecteurPromesse) detecteurPromesse = creerDetecteur();
  return detecteurPromesse;
}

async function creerDetecteur(): Promise<Detecteur> {
  const Natif = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): Detecteur; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector;
  if (Natif) {
    try {
      const formats = await Natif.getSupportedFormats();
      if (formats.includes("ean_13")) {
        return new Natif({ formats: FORMATS.filter((f) => formats.includes(f)) });
      }
    } catch {
      /* on bascule sur le WebAssembly */
    }
  }
  // Chargé seulement si nécessaire (iPhone, Firefox…) pour garder l'appli légère.
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  prepareZXingModule({
    overrides: {
      locateFile: (chemin: string, prefixe: string) =>
        chemin.endsWith(".wasm") ? "/zxing/zxing_reader.wasm" : prefixe + chemin,
    },
    fireImmediately: false,
  });
  return new BarcodeDetector({ formats: [...FORMATS] }) as unknown as Detecteur;
}

/**
 * Analyse la vidéo en continu (~8 images/s) et appelle `surCode` pour chaque
 * code fiable. Un code dont la clé de contrôle est valide est accepté tout de
 * suite ; sinon (UPC-E, lecture douteuse) il doit être lu deux fois de suite.
 * Renvoie une fonction d'arrêt.
 */
export function lancerDetection(
  video: HTMLVideoElement,
  detecteur: Detecteur,
  surCode: (code: string) => void,
): () => void {
  let actif = true;
  let occupe = false;
  let precedent = "";
  let derniereAnalyse = 0;
  const INTERVALLE = 120;

  const analyser = async () => {
    if (!actif) return;
    const maintenant = performance.now();
    if (!occupe && video.readyState >= 2 && maintenant - derniereAnalyse >= INTERVALLE) {
      occupe = true;
      derniereAnalyse = maintenant;
      try {
        const resultats = await detecteur.detect(video);
        for (const r of resultats) {
          const code = r.rawValue.replace(/\D/g, "");
          if (!code) continue;
          const fiable = r.format !== "upc_e" && cleGs1Valide(code);
          if (fiable || code === precedent) {
            precedent = "";
            if (actif) surCode(code);
            break;
          }
          precedent = code;
        }
      } catch {
        /* image illisible : on passe à la suivante */
      }
      occupe = false;
    }
    planifier();
  };

  const planifier = () => {
    if (!actif) return;
    const v = video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => void analyser());
    else requestAnimationFrame(() => void analyser());
  };

  planifier();
  return () => {
    actif = false;
  };
}
