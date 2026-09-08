import { notFound } from "next/navigation";
import { getUidBatch } from "@/lib/api/uid";
import { StampJobDetail } from "@/components/stamps/StampJobDetail";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadUid } from "@/lib/auth/permissions";
import { requireSession, withAccessToken } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { isUuid } from "@/lib/uid-batch";

export default async function StampJobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { jobId } = await params;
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
      batch={uidBatch.data}
      stampHierarchy={stampHierarchy}
    />
  );
}
