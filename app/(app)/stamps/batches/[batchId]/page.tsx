import { notFound, redirect } from "next/navigation";
import { StampBatchHub } from "@/components/stamps/StampOrderBatchDetail";
import { withAccessToken } from "@/lib/dal";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { alternatePathForStampBatchId } from "@/lib/stamp-entity-resolve";

export default async function StampBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const [{ batchId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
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
