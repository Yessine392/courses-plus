// Génère public/sw.js à partir de scripts/sw.modele.js avec une version propre au build.
// Lancé avant chaque build (prebuild) et après `npm install` (pour `npm run dev`).
import { readFile, writeFile } from "node:fs/promises";

const version =
  (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 10) || Date.now().toString(36);
const modele = await readFile(new URL("./sw.modele.js", import.meta.url), "utf8");
await writeFile(new URL("../public/sw.js", import.meta.url), modele.replace("__VERSION__", version));
console.log(`✓ public/sw.js généré (version ${version})`);
