import { redirect } from "next/navigation";
import { stampBatchesListPath } from "@/lib/stamp-nav";

export default function LegacyUidBatchesListRedirectPage() {
  redirect(stampBatchesListPath());
}
