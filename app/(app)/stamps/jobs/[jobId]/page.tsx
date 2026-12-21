import { notFound } from "next/navigation";
import { getUidBatch } from "@/lib/api/uid";
import { StampJobDetail } from "@/components/stamps/StampJobDetail";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadUid } from "@/lib/auth/permissions";
import { withAccessToken } from "@/lib/dal";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { isUuid } from "@/lib/uid-batch";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampJobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const [{ jobId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

    if (!isUuid(jobId)) notFound();

  const uidBatch = await query((token) => getUidBatch(token, jobId));
  if (!uidBatch.ok) {
    if (uidBatch.error.status === 404) notFound();
    return <PageFailure locale={locale} error={uidBatch.error} />;
  }

  const stampHierarchy = uidBatch.data.stampBatchId
    ? await withAccessToken((token) =>
        getStampHierarchy(token, { batchId: uidBatch.data.stampBatchId! }),
      )
    : null;

  return (
    <StampJobDetail
      locale={locale}
      user={user}
      batch={uidBatch.data}
      stampHierarchy={stampHierarchy}
    />
  );
}
