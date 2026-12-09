import type { Metadata } from "next";
import { Placard } from "@/components/Placard";

export const metadata: Metadata = { title: "Placard" };

/** Dates de péremption, alertes et idées pour finir les restes. */
export default function Page() {
  return <Placard />;
}
