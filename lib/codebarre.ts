/**
 * Outils purs pour les codes-barres (EAN-13, EAN-8, UPC-A, GTIN-14).
 * Aucune dépendance au navigateur : testables et utilisables côté serveur.
 */

/** Ne garde que les chiffres. */
export function nettoyerCode(saisie: string): string {
  return saisie.replace(/\D/g, "");
}

/**
 * Vérifie la clé de contrôle GS1 (dernier chiffre).
 * Valable pour EAN-8, UPC-A (12), EAN-13 et GTIN-14.
 */
export function cleGs1Valide(code: string): boolean {
  if (!/^\d+$/.test(code)) return false;
  if (![8, 12, 13, 14].includes(code.length)) return false;
  const chiffres = code.split("").map(Number);
  const cle = chiffres.pop()!;
  // En partant de la droite, on pondère alternativement par 3 et par 1.
  let somme = 0;
  for (let i = chiffres.length - 1, poids = 3; i >= 0; i--, poids = poids === 3 ? 1 : 3) {
    somme += chiffres[i] * poids;
  }
  return (10 - (somme % 10)) % 10 === cle;
}

/**
 * Format accepté par nos routes : de 6 à 14 chiffres (Open Food Facts
 * connaît aussi quelques codes internes courts). La clé n'est pas exigée
 * ici, car les UPC-E et certains codes magasin ne la respectent pas.
 */
export function formatCodeAccepte(code: string): boolean {
  return /^\d{6,14}$/.test(code);
}
