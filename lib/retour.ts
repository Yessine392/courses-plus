/**
 * Retour sensoriel à la détection d'un code : vibration courte et bip discret.
 * (iOS ne permet pas la vibration depuis le web : seul le son est joué.)
 */
let contexte: AudioContext | null = null;

/** À appeler lors d'un geste de l'utilisateur pour « débloquer » l'audio sur iOS. */
export function preparerAudio() {
  if (typeof window === "undefined" || contexte) return;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Ctor) contexte = new Ctor();
}

export function signalerDetection({ son, vibration }: { son: boolean; vibration: boolean }) {
  if (vibration && "vibrate" in navigator) navigator.vibrate(35);
  if (!son) return;
  try {
    preparerAudio();
    if (!contexte) return;
    if (contexte.state === "suspended") void contexte.resume();
    // Deux notes très courtes et douces (pas de bip agressif).
    const t = contexte.currentTime;
    for (const [i, freq] of [880, 1320].entries()) {
      const osc = contexte.createOscillator();
      const gain = contexte.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.08, t + i * 0.07 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.09);
      osc.connect(gain).connect(contexte.destination);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.1);
    }
  } catch {
    /* le son est un bonus : on ignore toute erreur */
  }
}
