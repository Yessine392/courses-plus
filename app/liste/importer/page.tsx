import type { Metadata } from "next";
import { ImportListe } from "@/components/ImportListe";

export const metadata: Metadata = { title: "Liste reçue", robots: { index: false } };

/** /liste/importer#l=… : ajoute à sa liste une liste partagée par un proche. */
export default function Page() {
  return <ImportListe />;
}
