import Link from "next/link";
import { listUidBatchMarks } from "@/lib/api/dotcode";
import { getStampBatch } from "@/features/stamps/api";
import { getUidPolicy } from "@/lib/api/uid";
import type { AuthUser, UidBatch } from "@/lib/api/types";
import { UidBatchRetryForm } from "@/features/stamps/components/UidBatchRetryForm";
import { StampGenerationPoller } from "@/features/stamps/components/StampGenerationPoller";
import { canCreateUid } from "@/lib/auth/permissions";
import { uidBatchSigningActive } from "@/lib/uid-batch";
import { GeneratedStampsGrid } from "@/features/stamps/components/GeneratedStampsGrid";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { stampOrderItemTitle } from "@/features/stamps/components/StampOrderGrids";
import {
  StampBreadcrumb,
  StampHierarchyRail,
} from "@/features/stamps/components/StampHierarchyRail";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { StampHierarchyContext } from "@/lib/stamp-hierarchy";
import { listAllStamps } from "@/lib/platform-lists";
import { query, queryRecord } from "@/lib/query";
import { inventoryListHref } from "@/components/inventory/InventoryListTabNav";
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

  return (
    <>
      <StampBreadcrumb locale={locale} crumbs={crumbs} />
      <PageHeader
        locale={locale}
        title={t(locale, "uid.generationJob")}
        status={batch.status}
        breadcrumb={false}
        meta={
          <span className="font-mono">
            {batch.id}
            {batch.createdAt
              ? ` · ${t(locale, "common.created")} ${formatDate(batch.createdAt, locale)}`
              : ""}
          </span>
        }
      />
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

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
                  value={batch.marksReady != null ? String(batch.marksReady) : undefined}
                />
                {batch.failureReason ? (
                  <DetailField label={t(locale, "ops.marksFailed")} value={batch.failureReason} />
                ) : null}
                {batch.stampBatchId ? (
                  <DetailField
                    label={t(locale, "common.batch")}
                    value={
                      stampBatchHref ? (
                        <Link href={stampBatchHref} className="page-crumb-link font-mono">
                          {stampBatch.ok
                            ? stampBatch.data.batchNumber ?? batch.stampBatchId
                            : stampBatchRecord?.batchNumber ?? batch.stampBatchId}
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
                    label={t(locale, "common.policy")}
                    value={
                      policy.ok ? (
                        <Link href={`/uid-policies/${policy.data.id}`} className="ui-link">
                          {policy.data.code}
                        </Link>
                      ) : (
                        batch.serializationRuleId
                      )
                    }
                    mono={!policy.ok}
                  />
                ) : null}
              </DetailFieldGrid>
            </DetailPanel>

            {stampOrder ? (
              <DetailPanel title={t(locale, "stamps.hierarchyTrail")}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <Link href={stampOrderPath(stampOrder.id)} className="page-crumb-link">
                    {stampOrder.orderNumber ?? stampOrder.id.slice(0, 8)}
                  </Link>
                  {stampLine ? (
                    <span className="text-ink-soft">{stampOrderItemTitle(locale, stampLine)}</span>
                  ) : null}
                  {stampBatchHref ? (
                    <Link href={stampBatchHref} className="page-crumb-link font-mono">
                      {stampBatch.ok
                        ? stampBatch.data.batchNumber ?? batch.stampBatchId
                        : stampBatchRecord?.batchNumber ?? batch.stampBatchId}
                    </Link>
                  ) : null}
                </div>
              </DetailPanel>
            ) : null}

            <StampGenerationPoller locale={locale} active={signing} />
            {signing ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.signingMarks")}</p>
            ) : null}
            {failed ? (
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
              </DetailPanel>
            ) : generated ? (
              <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
            ) : null}
            {stamps.ok && stamps.data.length ? (
              <DetailPanel
                title={t(locale, "inventory.title")}
                description={t(locale, "stamps.childGridHint")}
              >
                <GeneratedStampsGrid locale={locale} stamps={stamps.data} />
              </DetailPanel>
            ) : null}

          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "stamps.lifecycle")}
            description={t(locale, "uid.batchNextStep")}
          >
            <LifecycleNextStep>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href={stampBatchesListPath()} variant="ghost">
                  {t(locale, "nav.issueUids")}
                </ButtonLink>
                {batch.stampBatchId ? (
                  <ButtonLink href={stampBatchPath(batch.stampBatchId)} variant="ghost">
                    {t(locale, "stamps.batch")}
                  </ButtonLink>
                ) : null}
                {generated ? (
                  <ButtonLink href={`/stamps/dot-code?job=${batch.id}`} variant="primary">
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
          </LifecycleAside>
        }
      />
    </>
  );
}

export { stampJobPath };
