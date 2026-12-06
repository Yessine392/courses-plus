import type { Metadata } from "next";
import { ListeCourses } from "@/components/ListeCourses";

export const metadata: Metadata = { title: "Ma liste de courses" };

export default function Page() {
  return <ListeCourses />;
}
