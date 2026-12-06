import type { Metadata } from "next";
import { Historique } from "@/components/Historique";

export const metadata: Metadata = { title: "Historique et favoris" };

export default function Page() {
  return <Historique />;
}
