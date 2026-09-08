import { redirect } from "next/navigation";
import { stampBatchPath } from "@/lib/stamp-nav";

export default async function StampOrderBatchRedirectPage({
  params,
}: {
  params: Promise<{ id: string; batchId: string }>;
}) {
  const { batchId } = await params;
  redirect(stampBatchPath(batchId));
}
