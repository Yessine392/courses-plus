import type { Metadata } from "next";
import { Comparaison } from "@/components/Comparaison";

export const metadata: Metadata = { title: "Comparer" };

export default function Page() {
  return <Comparaison />;
}
