import type { Metadata } from "next";
import { MesCriteres } from "@/components/MesCriteres";

export const metadata: Metadata = { title: "Mes critères" };

export default function Page() {
  return <MesCriteres />;
}
