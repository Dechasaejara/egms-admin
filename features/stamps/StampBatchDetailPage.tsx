import "server-only";

import { notFound, redirect } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { canReadStamps, canReadUid } from "@/lib/auth/permissions";
import { StampBatchHub } from "@/features/stamps/components/StampOrderBatchDetail";
import { ForbiddenState } from "@/components/ui/QueryState";
import { withAccessToken } from "@/lib/dal";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { alternatePathForStampBatchId } from "@/features/stamps/lib/stamp-entity-resolve";
import type { Locale } from "@/lib/i18n";

export async function StampBatchDetailPage({
  locale,
  actor,
  batchId,
}: {
  locale: Locale;
  actor: AuthUser;
  batchId: string;
}) {
  if (!canReadStamps(actor) && !canReadUid(actor)) {
    return <ForbiddenState locale={locale} />;
  }

  const hierarchy = await withAccessToken((token) =>
    getStampHierarchy(token, { batchId }),
  );
  if (!hierarchy?.batch || !hierarchy.order) {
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
      user={actor}
      order={order}
      line={line}
      batch={batch}
      uidJobs={uidJobs}
    />
  );
}
