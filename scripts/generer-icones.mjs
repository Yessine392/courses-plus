// Génère les icônes PNG de la PWA à partir de public/icones/icone.svg (node scripts/generer-icones.mjs).
import sharp from "sharp";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../public/icones/icone.svg", import.meta.url));
const sorties = [
  ["icone-192.png", 192, 0],
  ["icone-512.png", 512, 0],
  ["apple-touch-icon.png", 180, 0],
  // Icône « maskable » : marge de sécurité de 10 % autour du motif.
  ["icone-maskable-512.png", 512, 52],
];
for (const [nom, taille, marge] of sorties) {
  const interieur = taille - marge * 2;
  const image = await sharp(svg).resize(interieur, interieur).png().toBuffer();
  await sharp({ create: { width: taille, height: taille, channels: 4, background: marge ? "#0b5d6e" : { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: image, top: marge, left: marge }])
    .png()
    .toFile(new URL(`../public/icones/${nom}`, import.meta.url).pathname);
  console.log("✓", nom);
}
