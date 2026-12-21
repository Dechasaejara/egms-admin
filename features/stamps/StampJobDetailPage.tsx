import "server-only";

import { notFound } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { canReadUid } from "@/lib/auth/permissions";
import { StampJobDetail } from "@/features/stamps/components/StampJobDetail";
import { getUidBatchForFeature } from "@/features/stamps/api";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { withAccessToken } from "@/lib/dal";
import { query, type FeatureResult } from "@/lib/query";
import { getStampHierarchy } from "@/lib/stamp-hierarchy";
import { isUuid } from "@/lib/uid-batch";
import type { Locale } from "@/lib/i18n";
import type { UidBatch } from "@/lib/api/types";
import type { StampHierarchyContext } from "@/lib/stamp-hierarchy";

type StampJobDetailModel = {
  batch: UidBatch;
  stampHierarchy: StampHierarchyContext | null;
};

async function loadStampJobDetailModel(
  actor: AuthUser,
  jobId: string,
): Promise<FeatureResult<StampJobDetailModel> | { kind: "missing" }> {
  if (!canReadUid(actor)) return { kind: "forbidden" };
  if (!isUuid(jobId)) return { kind: "missing" };

  const uidBatch = await query((token) => getUidBatchForFeature(token, jobId));
  if (!uidBatch.ok) {
    if (uidBatch.error.status === 404) return { kind: "missing" };
    return { kind: "error", error: uidBatch.error };
  }

  const stampHierarchy = uidBatch.data.stampBatchId
    ? await withAccessToken((token) =>
        getStampHierarchy(token, { batchId: uidBatch.data.stampBatchId! }),
      )
    : null;

  return {
    kind: "ok",
    data: {
      batch: uidBatch.data,
      stampHierarchy,
    },
  };
}

export async function StampJobDetailPage({
  locale,
  actor,
  jobId,
}: {
  locale: Locale;
  actor: AuthUser;
  jobId: string;
}) {
  const model = await loadStampJobDetailModel(actor, jobId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "missing") notFound();
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <StampJobDetail
      locale={locale}
      user={actor}
      batch={model.data.batch}
      stampHierarchy={model.data.stampHierarchy}
    />
  );
}
