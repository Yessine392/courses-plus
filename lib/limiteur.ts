/**
 * Limiteur d'appels sortants vers Open Food Facts (par instance du serveur).
 *
 * OFF autorise 10 recherches et 15 lectures de produit par minute et par IP.
 * Toutes les personnes passent par les mêmes serveurs : on garde une marge,
 * on fait patienter un appel quelques secondes si besoin, et après un refus
 * d'OFF (429 ou 503) on cesse d'appeler pendant un moment au lieu d'insister.
 */
export class Limiteur {
  private appels: number[] = [];
  private pauseJusqua = 0;

  constructor(
    private readonly max: number,
    private readonly fenetreMs = 60_000,
    private readonly maintenant: () => number = Date.now,
  ) {}

  /** Délai (ms) avant qu'un nouvel appel soit permis ; 0 = tout de suite. */
  delaiAvantAppel(): number {
    const t = this.maintenant();
    this.appels = this.appels.filter((a) => t - a < this.fenetreMs);
    const pause = Math.max(0, this.pauseJusqua - t);
    if (this.appels.length < this.max) return pause;
    return Math.max(pause, this.appels[0] + this.fenetreMs - t);
  }

  /** Note un appel qui part maintenant. */
  noter() {
    this.appels.push(this.maintenant());
  }

  /** OFF a refusé (trop d'appels) : on se met en pause. */
  suspendre(dureeMs = 60_000) {
    this.pauseJusqua = Math.max(this.pauseJusqua, this.maintenant() + dureeMs);
  }
}

/** Erreur « trop d'appels » : l'appelant peut indiquer quand réessayer. */
export class TropDAppels extends Error {
  constructor(public readonly reessayerDansS: number) {
    super("Open Food Facts est très sollicité, réessayez dans un instant.");
  }
}

/**
 * Attend un créneau (au plus `attenteMaxMs`), sinon lève `TropDAppels`.
 */
export async function obtenirCreneau(limiteur: Limiteur, attenteMaxMs: number): Promise<void> {
  const delai = limiteur.delaiAvantAppel();
  if (delai > attenteMaxMs) throw new TropDAppels(Math.ceil(delai / 1000));
  if (delai > 0) await new Promise((r) => setTimeout(r, delai));
  limiteur.noter();
}
