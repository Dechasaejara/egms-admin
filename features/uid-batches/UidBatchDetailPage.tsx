import "server-only";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getStampBatch, getStampOrder } from "@/lib/api/stamps";
import type { AuthUser, StampMarkRow, UidBatch, UidPolicy } from "@/lib/api/types";
import { UidBatchRetryForm } from "@/features/stamps/components/UidBatchRetryForm";
import { canCreateUid, canReadUid } from "@/lib/auth/permissions";
import {
  getUidBatchForFeature,
  getUidPolicyForUidBatchFeature,
  listUidBatchMarksForFeature,
} from "@/features/uid-batches/api";
import { parseListUidBatchMarksQuery } from "@/features/uid-batches/schemas";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, formatQty, titleCase } from "@/lib/format";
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
  const failed = status === "FAILED";
  const entityCode = batch.id.slice(0, 8);
  const markRows = marks?.ok ? marks.data.data : [];
  const quantityLabel = formatQty(batch.quantity ?? batch.generatedCount, locale);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/uid-batches"
        parentLabel={t(locale, "nav.uidBatches")}
        currentLabel={t(locale, "uid.generationJob")}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="uid"
        ariaLabel={t(locale, "common.entitySummary")}
        title={t(locale, "uid.generationJob")}
        subtitle={
          <span className="font-mono">
            {batch.id}
            {batch.createdAt
              ? ` · ${t(locale, "common.created")} ${formatDate(batch.createdAt, locale)}`
              : ""}
          </span>
        }
        verified={generated}
        verifiedLabel={t(locale, "common.verified")}
        status={batch.status}
        meta={[
          {
            id: "qty",
            label: t(locale, "common.quantity"),
            value: quantityLabel,
            icon: "record",
          },
          {
            id: "marks",
            label: t(locale, "ops.marksReady"),
            value: batch.marksReady != null ? String(batch.marksReady) : undefined,
            icon: "stamp",
          },
          {
            id: "policy",
            label: t(locale, "common.policy"),
            value: batch.serializationRuleId ? (
              policy?.ok ? (
                <Link
                  href={`/uid-policies/${policy.data.id}`}
                  className="ui-link font-mono"
                >
                  {policy.data.code}
                </Link>
              ) : (
                batch.serializationRuleId
              )
            ) : undefined,
            icon: "shield",
            mono: !policy?.ok,
          },
          {
            id: "stamp-batch",
            label: t(locale, "common.batch"),
            value: batch.stampBatchId ? (
              <Link href={stampBatchPath(batch.stampBatchId)} className="ui-link font-mono">
                {batch.stampBatchId.slice(0, 8)}
              </Link>
            ) : undefined,
            icon: "inventory",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "quantity",
            label: t(locale, "common.quantity"),
            value: quantityLabel,
            tone: "primary",
            icon: "record",
            tabId: "uid-batch-overview",
          },
          {
            id: "marks-ready",
            label: t(locale, "ops.marksReady"),
            value: batch.marksReady != null ? String(batch.marksReady) : "—",
            tone: "blue",
            icon: "stamp",
            tabId: "uid-batch-marks",
          },
          {
            id: "marks-listed",
            label: t(locale, "ops.printMarks"),
            value: marks?.ok ? String(markRows.length) : generated ? "0" : "—",
            tone: "gold",
            icon: "uid",
            tabId: "uid-batch-marks",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="uid-batch-overview"
              title={t(locale, "stamps.jobOverviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "stamps.jobOverviewTitle")}
                    description={t(locale, "stamps.jobOverviewHint")}
                    icon="uid"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="record"
                        label={t(locale, "common.quantity")}
                        value={quantityLabel}
                      />
                      <DetailField
                        icon="refresh"
                        label={t(locale, "common.status")}
                        value={<StatusBadge status={batch.status} locale={locale} />}
                      />
                      <DetailField
                        icon="stamp"
                        label={t(locale, "ops.marksReady")}
                        value={
                          batch.marksReady != null ? String(batch.marksReady) : undefined
                        }
                      />
                      {batch.failureReason ? (
                        <DetailField
                          icon="audit"
                          label={t(locale, "ops.marksFailed")}
                          value={batch.failureReason}
                        />
                      ) : null}
                      {batch.stampBatchId ? (
                        <DetailField
                          icon="inventory"
                          label={t(locale, "common.batch")}
                          value={
                            <Link
                              href={stampBatchPath(batch.stampBatchId)}
                              className="ui-link font-mono"
                            >
                              {batch.stampBatchId}
                            </Link>
                          }
                        />
                      ) : null}
                      {batch.serializationRuleId ? (
                        <DetailField
                          icon="shield"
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
                      <DetailField
                        icon="calendar"
                        label={t(locale, "common.created")}
                        value={formatDate(batch.createdAt, locale)}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "uid.workflowTitle")}
                    description={t(locale, "uid.batchNextStep")}
                    status={batch.status}
                    statusMessage={
                      <>
                        {t(locale, "stamps.jobStatusCurrently")}{" "}
                        <strong>{titleCase(batch.status ?? "")}</strong>
                      </>
                    }
                  >
                    {signing ? (
                      <p className="text-sm text-ink-soft">
                        {t(locale, "ops.signingMarks")}
                      </p>
                    ) : null}
                    {failed ? (
                      <p className="text-sm text-bad">{t(locale, "ops.marksFailed")}</p>
                    ) : null}
                    {canRetry ? (
                      <UidBatchRetryForm locale={locale} uidBatchId={batch.id} />
                    ) : null}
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
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            {markRows.length ? (
              <DetailTabTableCard
                id="uid-batch-marks"
                title={t(locale, "ops.printMarks")}
                tabIcon="uid"
                recordsLabel={t(locale, "common.recordsShown", {
                  count: String(markRows.length),
                })}
              >
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  rowIds={markRows.map((row, index) => row.uid ?? `mark-${index}`)}
                  columns={[
                    t(locale, "common.uid"),
                    t(locale, "ops.dotCodePitch"),
                  ]}
                  empty={t(locale, "ops.noMarksYet")}
                  rows={markRows.map((row) => [
                    <span key={row.uid ?? row.qrPayload} className="font-mono">
                      {row.uid ?? "—"}
                    </span>,
                    row.pitchMm != null ? String(row.pitchMm) : "—",
                  ])}
                />
              </DetailTabTableCard>
            ) : generated ? (
              <p className="px-6 text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
            ) : null}
          </>
        }
      />
    </>
  );
}