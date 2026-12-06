// Copie le moteur ZXing (WebAssembly) dans public/ pour le servir depuis notre domaine,
// sans dépendre d'un CDN tiers. Lancé automatiquement après `npm install`.
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
// zxing-wasm/reader → …/zxing-wasm/dist/cjs/reader/index.js ; le .wasm est dans …/dist/reader/
const entree = require.resolve("zxing-wasm/reader");
const source = path.resolve(path.dirname(entree), "../../reader/zxing_reader.wasm");
const cible = new URL("../public/zxing/zxing_reader.wasm", import.meta.url).pathname;
await mkdir(path.dirname(cible), { recursive: true });
await copyFile(source, cible);
console.log("✓ zxing_reader.wasm copié dans public/zxing/");
