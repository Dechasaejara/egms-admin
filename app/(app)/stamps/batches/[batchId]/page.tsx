import { StampBatchDetailPage } from "@/features/stamps/StampBatchDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampBatchDetailRoutePage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const [{ batchId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <StampBatchDetailPage locale={locale} actor={session.user} batchId={batchId} />
  );
}
