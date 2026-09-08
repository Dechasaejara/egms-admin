import { redirect } from "next/navigation";
import { stampOrdersListPath } from "@/lib/stamp-nav";

export default function StampsIndexPage() {
  redirect(stampOrdersListPath());
}
