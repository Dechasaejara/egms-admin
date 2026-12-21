import "server-only";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getStampBatch, getStampOrder } from "@/lib/api/stamps";
import type { AuthUser, StampMarkRow, UidBatch, UidPolicy } from "@/lib/api/types";
import { UidBatchRetryForm } from "@/components/stamps/UidBatchRetryForm";
import { canCreateUid, canReadUid } from "@/lib/auth/permissions";
import {
  getUidBatchForFeature,
  getUidPolicyForUidBatchFeature,
  listUidBatchMarksForFeature,
} from "@/features/uid-batches/api";
import { parseListUidBatchMarksQuery } from "@/features/uid-batches/schemas";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";
import { isUuid, uidBatchSigningActive } from "@/lib/uid-batch";

type UidBatchDetailModel = {
  batch: UidBatch;
  policy: QueryResult<UidPolicy> | null;
  marks: QueryResult<{ data: StampMarkRow[] }> | null;
  canRetry: boolean;
};

async function loadUidBatchDetailModel(
  actor: AuthUser,
  id: string,
  marksQuery: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<UidBatchDetailModel> | { kind: "missing" }> {
  if (!canReadUid(actor)) return { kind: "forbidden" };
  if (!isUuid(id)) return { kind: "missing" };

  const uidBatch = await query((token) => getUidBatchForFeature(token, id));
  if (!uidBatch.ok) {
    if (uidBatch.error.status !== 404) {
      return { kind: "error", error: uidBatch.error };
    }

    const stampBatch = await query((token) => getStampBatch(token, id));
    if (stampBatch.ok) redirect(stampBatchPath(id));

    const stampOrder = await query((token) => getStampOrder(token, id));
    if (stampOrder.ok) redirect(stampOrderPath(id));

    return { kind: "missing" };
  }

  const batch = uidBatch.data;
  const status = (batch.status ?? "").toUpperCase();
  const generated = status === "GENERATED";
  const parsedMarks = parseListUidBatchMarksQuery(marksQuery);

  const [policy, marks] = await Promise.all([
    batch.serializationRuleId
      ? query((token) =>
          getUidPolicyForUidBatchFeature(token, batch.serializationRuleId!),
        )
      : Promise.resolve(null),
    generated
      ? query((token) =>
          listUidBatchMarksForFeature(token, batch.id, parsedMarks),
        )
      : Promise.resolve(null),
  ]);

  return {
    kind: "ok",
    data: {
      batch,
      policy,
      marks,
      canRetry: status === "FAILED" && canCreateUid(actor),
    },
  };
}

export async function UidBatchDetailPage({
  locale,
  actor,
  batchId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  batchId: string;
  params?: Record<string, string | string[] | undefined>;
}) {
  const model = await loadUidBatchDetailModel(actor, batchId, params ?? {});
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "missing") notFound();
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { batch, policy, marks, canRetry } = model.data;
  const status = (batch.status ?? "").toUpperCase();
  const signing = uidBatchSigningActive(status);
  const generated = status === "GENERATED";

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.generationJob")}
        description={t(locale, "uid.batchDetails")}
        status={batch.status}
        meta={
          <span className="font-mono">
            {batch.id}
            {batch.createdAt
              ? ` · ${t(locale, "common.created")} ${formatDate(batch.createdAt, locale)}`
              : ""}
          </span>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.quantity")}
                  value={formatQty(batch.quantity ?? batch.generatedCount, locale)}
                />
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={batch.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "ops.marksReady")}
                  value={
                    batch.marksReady != null ? String(batch.marksReady) : undefined
                  }
                />
                {batch.failureReason ? (
                  <DetailField
                    label={t(locale, "ops.marksFailed")}
                    value={batch.failureReason}
                  />
                ) : null}
                {batch.stampBatchId ? (
                  <DetailField
                    label={t(locale, "common.batch")}
                    value={
                      <Link
                        href={stampBatchPath(batch.stampBatchId)}
                        className="page-crumb-link font-mono"
                      >
                        {batch.stampBatchId}
                      </Link>
                    }
                  />
                ) : null}
                {batch.serializationRuleId ? (
                  <DetailField
                    label={t(locale, "common.policy")}
                    value={
                      policy?.ok ? (
                        <Link
                          href={`/uid-policies/${policy.data.id}`}
                          className="ui-link"
                        >
                          {policy.data.code}
                        </Link>
                      ) : (
                        batch.serializationRuleId
                      )
                    }
                    mono={!policy?.ok}
                  />
                ) : null}
              </DetailFieldGrid>
            </DetailPanel>

            {signing ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.signingMarks")}</p>
            ) : null}
            {status === "FAILED" ? (
              <>
                <p className="text-sm text-bad">{t(locale, "ops.marksFailed")}</p>
                {canRetry ? (
                  <DetailPanel title={t(locale, "uid.retryGeneration")}>
                    <UidBatchRetryForm locale={locale} uidBatchId={batch.id} />
                  </DetailPanel>
                ) : null}
              </>
            ) : null}
            {marks?.ok && marks.data.data.length ? (
              <DetailPanel title={t(locale, "ops.printMarks")}>
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  rowIds={marks.data.data.map(
                    (row, index) => row.uid ?? `mark-${index}`,
                  )}
                  columns={[
                    t(locale, "common.uid"),
                    t(locale, "ops.dotCodePitch"),
                  ]}
                  empty={t(locale, "ops.noMarksYet")}
                  rows={marks.data.data.map((row) => [
                    <span key={row.uid ?? row.qrPayload} className="font-mono">
                      {row.uid ?? "—"}
                    </span>,
                    row.pitchMm != null ? String(row.pitchMm) : "—",
                  ])}
                />
              </DetailPanel>
            ) : generated ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
            ) : null}
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "uid.workflowTitle")}
            description={t(locale, "uid.batchNextStep")}
          >
            <LifecycleNextStep>
              <div className="flex flex-wrap gap-3">
                {batch.stampBatchId ? (
                  <ButtonLink
                    href={stampBatchPath(batch.stampBatchId)}
                    variant="ghost"
                  >
                    {t(locale, "common.batch")}
                  </ButtonLink>
                ) : null}
                <ButtonLink href={stampJobPath(batch.id)} variant="ghost">
                  {t(locale, "uid.generationJob")}
                </ButtonLink>
                {generated ? (
                  <ButtonLink
                    href={`/stamps/dot-code?job=${batch.id}`}
                    variant="primary"
                  >
                    {t(locale, "nav.dotCode")}
                  </ButtonLink>
                ) : null}
              </div>
            </LifecycleNextStep>
          </LifecycleAside>
        }
      />
    </>
  );
}
