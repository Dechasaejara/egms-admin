import { notFound } from "next/navigation";
import { StampBatchHub } from "@/components/stamps/StampOrderBatchDetail";
import { requireSession, withAccessToken } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";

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
