import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BarreNavigation } from "@/components/BarreNavigation";
import { PiedDePage } from "@/components/PiedDePage";
import { FournisseurMouvement } from "@/components/FournisseurMouvement";
import { EnregistrementSW } from "@/components/EnregistrementSW";
import { VerificationPlacard } from "@/components/VerificationPlacard";
import { BandeauHorsLigne } from "@/components/BandeauHorsLigne";

// Police Inter, servie par notre domaine (next/font) : aucune requête à Google côté visiteur.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Courses +", template: "%s · Courses +" },
  description:
    "Scannez un produit et comprenez en 3 secondes ce qu'il contient : Nutri-Score, transformation, additifs, allergènes, Green-Score. Gratuit, sans pub, sans pistage. Une appli Code Commun.",
  applicationName: "Courses +",
  appleWebApp: { capable: true, title: "Courses +", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icones/icone.svg", type: "image/svg+xml" }, { url: "/icones/icone-192.png", sizes: "192x192" }],
    apple: [{ url: "/icones/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f9" },
    { media: "(prefers-color-scheme: dark)", color: "#060a13" },
  ],
};

export default function RacineLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-fond text-texte antialiased">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-surface-pleine focus:px-4 focus:py-2"
        >
          Aller au contenu
        </a>
        <FournisseurMouvement>
          <BandeauHorsLigne />
          <main id="contenu" className="mx-auto w-full max-w-3xl pb-32">
            {children}
          </main>
          <PiedDePage />
          <BarreNavigation />
        </FournisseurMouvement>
        <EnregistrementSW />
        <VerificationPlacard />
      </body>
    </html>
  );
}
