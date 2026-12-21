import { redirect } from "next/navigation";
import { stampBatchPath } from "@/lib/stamp-nav";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampOrderItemBatchRedirectPage({
  params,
}: {
  params: Promise<{ id: string; itemId: string; batchId: string }>;
}) {
  const [{ batchId }] = await Promise.all([params, loadPageBootstrap()]);
  redirect(stampBatchPath(batchId));
}
