/**
 * Partage de la liste de courses sans compte ni serveur.
 *
 * La liste est compressée puis placée dans la partie « # » du lien
 * (/liste/importer#l=…). Cette partie n'est jamais envoyée au serveur par le
 * navigateur : seuls le téléphone qui partage et celui qui ouvre le lien la lisent.
 */
export interface ArticlePartage {
  libelle: string;
  code?: string;
}

const VERSION = 1;

function versBase64Url(octets: Uint8Array): string {
  let bin = "";
  for (const o of octets) bin += String.fromCharCode(o);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function depuisBase64Url(texte: string): Uint8Array {
  const b64 = texte.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function transformer(octets: Uint8Array, flux: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const sortie = new Blob([octets as BlobPart]).stream().pipeThrough(flux);
  return new Uint8Array(await new Response(sortie).arrayBuffer());
}

const compressionDisponible = () => typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";

/** Encode la liste pour un lien. Préfixe « z » = compressé, « j » = JSON brut. */
export async function encoderListe(articles: ArticlePartage[]): Promise<string> {
  const json = JSON.stringify({ v: VERSION, a: articles.map((a) => (a.code ? [a.libelle, a.code] : [a.libelle])) });
  const octets = new TextEncoder().encode(json);
  if (compressionDisponible()) return "z" + versBase64Url(await transformer(octets, new CompressionStream("deflate-raw")));
  return "j" + versBase64Url(octets);
}

/** Décode une liste reçue. Renvoie `null` si le lien est abîmé. */
export async function decoderListe(code: string): Promise<ArticlePartage[] | null> {
  try {
    const type = code[0];
    let octets = depuisBase64Url(code.slice(1));
    if (type === "z") octets = await transformer(octets, new DecompressionStream("deflate-raw"));
    else if (type !== "j") return null;
    const donnees = JSON.parse(new TextDecoder().decode(octets)) as { v?: number; a?: unknown };
    if (donnees.v !== VERSION || !Array.isArray(donnees.a)) return null;
    const articles: ArticlePartage[] = [];
    for (const brut of donnees.a.slice(0, 300)) {
      if (!Array.isArray(brut) || typeof brut[0] !== "string") continue;
      const libelle = brut[0].trim().slice(0, 120);
      const codeProduit = typeof brut[1] === "string" && /^\d{6,14}$/.test(brut[1]) ? brut[1] : undefined;
      if (libelle) articles.push(codeProduit ? { libelle, code: codeProduit } : { libelle });
    }
    return articles;
  } catch {
    return null;
  }
}

/** Lien complet à partager. */
export function lienPartage(origine: string, code: string): string {
  return `${origine}/liste/importer#l=${code}`;
}
