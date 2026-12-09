import type { Metadata } from "next";
import { APropos } from "@/components/APropos";

export const metadata: Metadata = {
  title: "À propos",
  description: "Mission, sources de données, vie privée et contribution à Open Food Facts.",
};

export default function Page() {
  return <APropos />;
}
