import type { MetadataRoute } from "next";

/** Manifeste PWA : rend Courses + installable sur l'écran d'accueil. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Courses + · Code Commun",
    short_name: "Courses +",
    description: "Scannez un produit et comprenez ce qu'il contient. Gratuit, sans pub, sans pistage.",
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#060a13",
    theme_color: "#0b5d6e",
    categories: ["food", "health", "shopping"],
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icones/icone.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      { name: "Ma liste de courses", url: "/liste", icons: [{ src: "/icones/icone-192.png", sizes: "192x192" }] },
      { name: "Historique", url: "/historique", icons: [{ src: "/icones/icone-192.png", sizes: "192x192" }] },
    ],
  };
}
