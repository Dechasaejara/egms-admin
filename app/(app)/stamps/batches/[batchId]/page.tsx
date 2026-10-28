import { notFound, redirect } from "next/navigation";
import { StampBatchHub } from "@/components/stamps/StampOrderBatchDetail";
import { requireSession, withAccessToken } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { alternatePathForStampBatchId } from "@/lib/stamp-entity-resolve";

export default async function StampBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { batchId } = await params;
  const hierarchy = await withAccessToken((token) =>
    getStampHierarchy(token, { batchId }),
  );
  if (!hierarchy?.batch) {
    const alternate = await withAccessToken((token) =>
      alternatePathForStampBatchId(token, batchId),
    );
    if (alternate) redirect(alternate);
    notFound();
  }

  const { order, batch, line, uidJobs } = hierarchy;

  return (
    <StampBatchHub
      locale={locale}
      user={user}
      order={order}
      line={line}
      batch={batch}
      uidJobs={uidJobs}
    />
  );
}
