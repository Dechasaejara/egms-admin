import Link from "next/link";
import { listUidBatchMarks } from "@/lib/api/dotcode";
import { getStampBatch } from "@/features/stamps/api";
import { getUidPolicy } from "@/lib/api/uid";
import type { AuthUser, UidBatch } from "@/lib/api/types";
import { UidBatchRetryForm } from "@/features/stamps/components/UidBatchRetryForm";
import { StampGenerationPoller } from "@/features/stamps/components/StampGenerationProgress";
import { canCreateUid } from "@/lib/auth/permissions";
import { uidBatchSigningActive } from "@/lib/uid-batch";
import { GeneratedStampsGrid } from "@/features/stamps/components/GeneratedStampsGrid";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { stampOrderItemTitle } from "@/features/stamps/components/StampOrderGrids";
import { StampHierarchyRail } from "@/features/stamps/components/StampHierarchyRail";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@/components/ds-next";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, formatQty, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { StampHierarchyContext } from "@/lib/stamp-hierarchy";
import { listAllStamps } from "@/lib/platform-lists";
import { query, queryRecord } from "@/lib/query";
import { inventoryListHref } from "@/features/inventory/components/InventoryListTabNav";
import {
  stampBatchPath,
  stampBatchesListPath,
  stampHierarchyCrumbs,
  stampJobPath,
  stampOrderPath,
} from "@/lib/stamp-nav";

export async function StampJobDetail({
  locale,
  user,
  batch,
  stampHierarchy,
}: {
  locale: Locale;
  user: AuthUser;
  batch: UidBatch;
  stampHierarchy: StampHierarchyContext | null;
}) {
  const [stampBatch, policy, stamps] = await Promise.all([
    batch.stampBatchId
      ? queryRecord((token) => getStampBatch(token, batch.stampBatchId!))
      : Promise.resolve({ ok: false as const, error: { message: "" } }),
    batch.serializationRuleId
      ? queryRecord((token) => getUidPolicy(token, batch.serializationRuleId!))
      : Promise.resolve({ ok: false as const, error: { message: "" } }),
    batch.stampBatchId
      ? query((token) =>
          listAllStamps(token).then((rows) =>
            rows.filter((stamp) => stamp.batchId === batch.stampBatchId),
          ),
        )
      : Promise.resolve({ ok: true as const, data: [] }),
  ]);

  const status = (batch.status ?? "").toUpperCase();
  const signing = uidBatchSigningActive(status);
  const generated = status === "GENERATED";
  const failed = status === "FAILED";
  const canRetry = failed && canCreateUid(user);
  const marks = generated
    ? await query((token) => listUidBatchMarks(token, batch.id))
    : null;
  const stampOrder = stampHierarchy?.order ?? null;
  const stampLine = stampHierarchy?.line;
  const stampBatchRecord = stampHierarchy?.batch;
  const stampBatchHref = batch.stampBatchId ? stampBatchPath(batch.stampBatchId) : undefined;
  const crumbs =
    stampHierarchy?.batch
      ? stampHierarchyCrumbs(locale, {
          order: stampOrder ?? undefined,
          batch: stampHierarchy.batch,
          focus: "uidJob",
          uidJobLabel: t(locale, "uid.generationJob"),
        })
      : [
          { href: stampBatchesListPath(), label: t(locale, "nav.issueUids") },
          { label: t(locale, "uid.generationJob") },
        ];

  const entityCode = batch.id.slice(0, 8);
  const batchLabel = stampBatch.ok
    ? stampBatch.data.batchNumber ?? batch.stampBatchId
    : stampBatchRecord?.batchNumber ?? batch.stampBatchId;
  const stampCount = stamps.ok ? stamps.data.length : 0;
  const marksCount = marks?.ok ? marks.data.data.length : 0;

  return (
    <>
      <DetailBreadcrumbBar
        backHref={
          batch.stampBatchId ? stampBatchPath(batch.stampBatchId) : stampBatchesListPath()
        }
        parentLabel={
          batch.stampBatchId
            ? batchLabel ?? t(locale, "stamps.batch")
            : t(locale, "nav.issueUids")
        }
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
          batch.stampBatchId && stampBatchHref ? (
            <Link href={stampBatchHref} className="ui-link font-mono">
              {batchLabel}
            </Link>
          ) : (
            <span className="font-mono">{batch.id}</span>
          )
        }
        verified={generated}
        verifiedLabel={t(locale, "common.verified")}
        status={batch.status}
        meta={[
          {
            id: "qty",
            label: t(locale, "common.quantity"),
            value: formatQty(batch.quantity ?? batch.generatedCount, locale),
            icon: "record",
          },
          {
            id: "policy",
            label: t(locale, "common.policy"),
            value: policy.ok ? (
              <Link href={`/uid-policies/${policy.data.id}`} className="ui-link">
                {policy.data.code}
              </Link>
            ) : (
              batch.serializationRuleId?.slice(0, 8)
            ),
            icon: "shield",
            mono: !policy.ok,
          },
          {
            id: "marks",
            label: t(locale, "ops.marksReady"),
            value: batch.marksReady != null ? String(batch.marksReady) : "—",
            icon: "check",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(batch.createdAt, locale),
            icon: "calendar",
          },
        ]}
      />
      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "quantity",
            label: t(locale, "common.quantity"),
            value: formatQty(batch.quantity ?? batch.generatedCount, locale),
            tone: "primary",
            icon: "record",
            tabId: "stamp-job-overview",
          },
          {
            id: "marks-ready",
            label: t(locale, "ops.marksReady"),
            value: batch.marksReady != null ? String(batch.marksReady) : "—",
            tone: "gold",
            icon: "check",
            tabId: "stamp-job-marks",
          },
          {
            id: "marks-rows",
            label: t(locale, "ops.printMarks"),
            value: marksCount,
            tone: "blue",
            icon: "qr",
            tabId: "stamp-job-marks",
          },
          {
            id: "stamps",
            label: t(locale, "inventory.title"),
            value: stampCount,
            tone: "teal",
            icon: "inventory",
            tabId: "stamp-job-inventory",
          },
        ]}
      />
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="stamp-job-overview"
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
                        value={formatQty(batch.quantity ?? batch.generatedCount, locale)}
                      />
                      <DetailField
                        icon="check"
                        label={t(locale, "common.status")}
                        value={<StatusBadge status={batch.status} locale={locale} />}
                      />
                      <DetailField
                        icon="qr"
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
                            stampBatchHref ? (
                              <Link
                                href={stampBatchHref}
                                className="page-crumb-link font-mono"
                              >
                                {batchLabel}
                              </Link>
                            ) : (
                              batch.stampBatchId
                            )
                          }
                          mono={!stampBatchHref}
                        />
                      ) : null}
                      {batch.serializationRuleId ? (
                        <DetailField
                          icon="shield"
                          label={t(locale, "common.policy")}
                          value={
                            policy.ok ? (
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
                          mono={!policy.ok}
                        />
                      ) : null}
                      {stampOrder ? (
                        <DetailField
                          icon="stamp"
                          label={t(locale, "stamps.order")}
                          value={
                            <Link
                              href={stampOrderPath(stampOrder.id)}
                              className="page-crumb-link"
                            >
                              {stampOrder.orderNumber ?? stampOrder.id.slice(0, 8)}
                            </Link>
                          }
                        />
                      ) : null}
                      {stampLine ? (
                        <DetailField
                          icon="line"
                          label={t(locale, "stamps.line")}
                          value={stampOrderItemTitle(locale, stampLine)}
                        />
                      ) : null}
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "stamps.lifecycle")}
                    description={t(locale, "uid.batchNextStep")}
                    steps={[
                      {
                        id: "created",
                        label: t(locale, "common.created"),
                        at: batch.createdAt,
                      },
                    ]}
                    status={batch.status}
                    statusMessage={
                      <>
                        {t(locale, "stamps.jobStatusCurrently")}{" "}
                        <strong>{titleCase(batch.status ?? "")}</strong>
                      </>
                    }
                  >
                    <LifecycleNextStep>
                      <div className="flex flex-wrap gap-3">
                        <ButtonLink href={stampBatchesListPath()} variant="ghost">
                          {t(locale, "nav.issueUids")}
                        </ButtonLink>
                        {batch.stampBatchId ? (
                          <ButtonLink
                            href={stampBatchPath(batch.stampBatchId)}
                            variant="ghost"
                          >
                            {t(locale, "stamps.batch")}
                          </ButtonLink>
                        ) : null}
                        {generated ? (
                          <ButtonLink
                            href={`/stamps/dot-code?job=${batch.id}`}
                            variant="primary"
                          >
                            {t(locale, "nav.dotCode")}
                          </ButtonLink>
                        ) : null}
                        <ButtonLink
                          href={inventoryListHref("stamps", {
                            organizationId:
                              stampOrder?.organizationId ??
                              stampHierarchy?.order.organizationId,
                            batchId:
                              batch.stampBatchId ??
                              stampBatchRecord?.id ??
                              (stampBatch.ok ? stampBatch.data.id : undefined),
                          })}
                          variant="ghost"
                        >
                          {t(locale, "nav.inventory")}
                        </ButtonLink>
                      </div>
                    </LifecycleNextStep>
                    {canRetry ? (
                      <UidBatchRetryForm locale={locale} uidBatchId={batch.id} />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <StampGenerationPoller locale={locale} active={signing} />
            {signing ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.signingMarks")}</p>
            ) : null}
            {failed ? (
              <p className="text-sm text-bad">{t(locale, "ops.marksFailed")}</p>
            ) : null}

            {marks?.ok && marks.data.data.length ? (
              <DetailTabTableCard
                id="stamp-job-marks"
                title={t(locale, "ops.printMarks")}
                tabIcon="qr"
                recordsLabel={t(locale, "common.recordsShown", {
                  count: String(marksCount),
                })}
              >
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  rowIds={marks.data.data.map((row, index) => row.uid ?? `mark-${index}`)}
                  columns={[t(locale, "common.uid"), t(locale, "ops.syncGenerateCap")]}
                  empty={t(locale, "ops.noMarksYet")}
                  rows={marks.data.data.map((row) => [
                    <span key={row.uid ?? row.qrPayload} className="font-mono">
                      {row.uid ?? "—"}
                    </span>,
                    row.pitchMm != null ? String(row.pitchMm) : "—",
                  ])}
                />
              </DetailTabTableCard>
            ) : generated ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
            ) : null}

            {stamps.ok && stamps.data.length ? (
              <DetailTabTableCard
                id="stamp-job-inventory"
                title={t(locale, "inventory.title")}
                description={t(locale, "stamps.childGridHint")}
                tabIcon="inventory"
                recordsLabel={t(locale, "common.recordsShown", {
                  count: String(stampCount),
                })}
              >
                <GeneratedStampsGrid locale={locale} stamps={stamps.data} />
              </DetailTabTableCard>
            ) : null}
          </>
        }
      />
    </>
  );
}

export { stampJobPath };
