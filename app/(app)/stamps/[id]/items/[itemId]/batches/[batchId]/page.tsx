import { redirect } from "next/navigation";
import { stampBatchPath } from "@/lib/stamp-nav";

export default async function StampOrderItemBatchRedirectPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string; batchId: string }>;
}) {
  const { batchId } = await params;
  redirect(stampBatchPath(batchId));
}
