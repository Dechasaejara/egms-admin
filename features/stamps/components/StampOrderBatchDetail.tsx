import Link from "next/link";
import { Suspense } from "react";
import { getStampBatchGeneration } from "@/features/stamps/api";
import { listUidPolicies } from "@/lib/api/uid";
import type { AuthUser, StampOrder, StampOrderItem } from "@/lib/api/types";
import { stampOrderItemTitle } from "@/features/stamps/components/StampOrderGrids";
import { StampHierarchyRail } from "@/features/stamps/components/StampHierarchyRail";
import { PrintPoolPanel } from "@/features/stamps/components/PrintPoolPanel";
import { StampBatchGenerationPanel } from "@/features/stamps/components/StampBatchGenerationPanel";
import { UidBatchGenerateForm } from "@/features/stamps/components/UidBatchGenerateForm";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@/components/ds-next";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { StampGenerationChunkProgress } from "@/features/stamps/components/StampGenerationChunkProgress";
import { getOrganization } from "@/lib/api/organizations";
import {
  buildChunkProgressView,
  generationProgressVisible,
} from "@/lib/stamp-chunk-progress";
import { CardSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateUid } from "@/lib/auth/permissions";
import { formatDate, formatQty, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import { inventoryListHref } from "@/features/inventory/components/InventoryListTabNav";
import {
  stampBatchPath,
  stampBatchesListPath,
  stampHierarchyCrumbs,
  stampJobPath,
  stampOrderPath,
  stampOrdersListPath,
} from "@/lib/stamp-nav";
import {
  stampBatchGenerationPolling,
  type UidGenerationJobRef,
} from "@/lib/uid-batch";
import { matchingUidPolicies, pickUidPolicy } from "@/lib/uid-policy";
import { normalizeStatus, remainingIssueQty } from "@/features/workflows/workflow";

export async function StampBatchHub({
  locale,
  user,
  order,
  line,
  batch,
  uidJobs = [],
}: {
  locale: Locale;
  user: AuthUser;
  order: StampOrder;
  line?: StampOrderItem;
  batch: IssuableStampBatch;
  uidJobs?: UidGenerationJobRef[];
}) {
  const remaining = remainingIssueQty(batch);
  const approved = normalizeStatus(order.status) === "APPROVED";
  const generator = canCreateUid(user);
  const policies = await query((token) => listUidPolicies(token, { status: "ACTIVE" }));
  const activePolicies = policies.ok ? policies.data : [];
  const matched = matchingUidPolicies(batch, activePolicies);
  const defaultPolicyId = pickUidPolicy(matched)?.id;
  const batchPath = stampBatchPath(batch.id);
  const crumbs = stampHierarchyCrumbs(locale, { order, batch, focus: "batch" });
  const jobs = uidJobs.length
    ? uidJobs
    : batch.uidGenerationBatchId
      ? [{ id: batch.uidGenerationBatchId }]
      : [];
  const issuedCount = Number(batch.issuedQuantity ?? 0);
  const batchIssued = normalizeStatus(batch.status) === "ISSUED";
  const printPoolReady = approved && batchIssued && issuedCount > 0;
  const generationQuery =
    approved && (issuedCount > 0 || jobs.length > 0 || remaining > 0)
      ? await query((token) => getStampBatchGeneration(token, batch.id))
      : null;
  const generationProgress = generationQuery?.ok ? generationQuery.data : null;
  const generationActive = stampBatchGenerationPolling(generationProgress, batch);
  const generationView =
    generationProgress && generationProgressVisible(generationProgress, batch)
      ? buildChunkProgressView(generationProgress)
      : null;
  const organization = order.organizationId
    ? await query((token) => getOrganization(token, order.organizationId))
    : null;

  const entityCode = batch.batchNumber ?? batch.id.slice(0, 8);
  const orgSubtitle = organization?.ok ? (
    <Link href={`/organizations/${order.organizationId}`} className="ui-link">
      <BilingualName
        en={organization.data.legalNameEn}
        am={organization.data.legalNameAm}
        locale={locale}
      />
    </Link>
  ) : (
    <span className="font-mono">{order.organizationId.slice(0, 8)}</span>
  );

  return (
    <>
      <DetailBreadcrumbBar
        backHref={stampOrdersListPath()}
        parentLabel={t(locale, "stamps.title")}
        currentLabel={entityCode}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />
      <DetailHeroCard
        locale={locale}
        icon="inventory"
        ariaLabel={t(locale, "common.entitySummary")}
        title={batch.batchNumber ?? t(locale, "stamps.batch")}
        subtitle={
          <Link href={stampOrderPath(order.id)} className="ui-link">
            {order.orderNumber ?? order.id.slice(0, 8)}
          </Link>
        }
        verified={batchIssued}
        verifiedLabel={t(locale, "common.verified")}
        status={batch.status}
        meta={[
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: orgSubtitle,
            icon: "org",
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: order.facility ? (
              <Link href={`/facilities/${order.facilityId}`} className="ui-link">
                <BilingualName
                  en={order.facility.nameEn}
                  am={order.facility.nameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              order.facilityId?.slice(0, 8)
            ),
            icon: "facility",
            mono: !order.facility,
          },
          {
            id: "qty",
            label: t(locale, "common.quantity"),
            value: formatQty(batch.quantity, locale),
            icon: "record",
          },
          {
            id: "expires",
            label: t(locale, "common.expires"),
            value: formatDate(batch.expiresAt, locale),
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
            value: formatQty(batch.quantity, locale),
            tone: "primary",
            icon: "record",
            tabId: "stamp-batch-overview",
          },
          {
            id: "issued",
            label: t(locale, "common.issuedQty"),
            value: formatQty(batch.issuedQuantity, locale),
            tone: "gold",
            icon: "check",
            tabId: "stamp-batch-jobs",
          },
          {
            id: "remaining",
            label: t(locale, "common.remaining"),
            value: formatQty(remaining, locale),
            tone: "teal",
            icon: "uid",
            tabId: "stamp-batch-overview",
          },
          {
            id: "jobs",
            label: t(locale, "uid.generationJob"),
            value: jobs.length,
            tone: "blue",
            icon: "inventory",
            tabId: "stamp-batch-jobs",
          },
        ]}
      />
      {generationView ? (
        <StampGenerationChunkProgress
          locale={locale}
          active={generationActive}
          totalChunks={generationView.totalChunks}
          completedPercent={generationView.completedPercent}
          inFlightCount={generationView.inFlightCount}
          summary={generationView.summary}
          segments={generationView.segments}
        />
      ) : null}
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="stamp-batch-overview"
              title={t(locale, "stamps.batchOverviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "stamps.batchOverviewTitle")}
                    description={t(locale, "stamps.batchOverviewHint")}
                    icon="inventory"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="stamp"
                        label={t(locale, "stamps.order")}
                        value={
                          <Link href={stampOrderPath(order.id)} className="page-crumb-link">
                            {order.orderNumber ?? order.id.slice(0, 8)}
                          </Link>
                        }
                      />
                      {line ? (
                        <DetailField
                          icon="record"
                          label={t(locale, "stamps.line")}
                          value={stampOrderItemTitle(locale, line)}
                        />
                      ) : null}
                      <DetailField
                        icon="inventory"
                        label={t(locale, "common.batch")}
                        value={batch.batchNumber ?? batch.id}
                        mono
                      />
                      <DetailField
                        icon="check"
                        label={t(locale, "common.status")}
                        value={<StatusBadge status={batch.status} locale={locale} />}
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "common.quantity")}
                        value={formatQty(batch.quantity, locale)}
                      />
                      <DetailField
                        icon="check"
                        label={t(locale, "common.issuedQty")}
                        value={formatQty(batch.issuedQuantity, locale)}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.remaining")}
                        value={formatQty(remaining, locale)}
                      />
                      {line?.product ? (
                        <DetailField
                          icon="product"
                          label={t(locale, "common.product")}
                          value={
                            <Link href={`/catalog/${line.productId}`} className="page-crumb-link">
                              <BilingualName
                                en={line.product.nameEn}
                                am={line.product.nameAm}
                                locale={locale}
                              />
                            </Link>
                          }
                        />
                      ) : line?.productId ? (
                        <DetailField
                          icon="product"
                          label={t(locale, "common.product")}
                          value={line.productId}
                          mono
                        />
                      ) : null}
                      {line?.markingType ? (
                        <DetailField
                          icon="qr"
                          label={t(locale, "common.markingType")}
                          value={
                            <BilingualName
                              en={line.markingType.nameEn}
                              am={line.markingType.nameAm}
                              locale={locale}
                            />
                          }
                        />
                      ) : line?.markingTypeId ? (
                        <DetailField
                          icon="qr"
                          label={t(locale, "common.markingType")}
                          value={line.markingTypeId}
                          mono
                        />
                      ) : null}
                      <DetailField
                        icon="calendar"
                        label={t(locale, "common.expires")}
                        value={formatDate(batch.expiresAt, locale)}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "stamps.lifecycle")}
                    description={t(locale, "stamps.workflowAside")}
                    steps={[
                      {
                        id: "created",
                        label: t(locale, "common.created"),
                        at: batch.createdAt,
                      },
                      {
                        id: "expires",
                        label: t(locale, "common.expires"),
                        at: batch.expiresAt,
                      },
                    ]}
                    status={batch.status}
                    statusMessage={
                      <>
                        {t(locale, "stamps.batchStatusCurrently")}{" "}
                        <strong>{titleCase(batch.status ?? "")}</strong>
                      </>
                    }
                  >
                    {!approved ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "stamps.generateAfterApprove")}
                        </p>
                        <Link href={stampOrderPath(order.id)} className="btn btn-ghost">
                          {t(locale, "stamps.backToOrder")}
                        </Link>
                      </LifecycleNextStep>
                    ) : null}
                    {approved && remaining > 0 && generator ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "uid.batchesGenerateHint")}
                        </p>
                        <Link href={stampBatchesListPath()} className="btn btn-ghost">
                          {t(locale, "nav.issueUids")}
                        </Link>
                      </LifecycleNextStep>
                    ) : null}
                    {approved && remaining <= 0 ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "stamps.batchFullyIssued")}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <Link
                            href={inventoryListHref("stamps", {
                              organizationId: order.organizationId,
                              batchId: batch.id,
                            })}
                            className="btn btn-primary"
                          >
                            {t(locale, "nav.inventory")}
                          </Link>
                          {jobs[0] ? (
                            <Link href={stampJobPath(jobs[0].id)} className="btn btn-ghost">
                              {t(locale, "uid.generationJob")}
                            </Link>
                          ) : null}
                        </div>
                      </LifecycleNextStep>
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            {generationProgress ? (
              <StampBatchGenerationPanel
                locale={locale}
                batch={batch}
                progress={generationProgress}
              />
            ) : null}

            {jobs.length ? (
              <DetailTabTableCard
                id="stamp-batch-jobs"
                title={t(locale, "uid.generationJob")}
                description={t(locale, "stamps.childGridHint")}
                tabIcon="uid"
                recordsLabel={t(locale, "common.recordsShown", {
                  count: String(jobs.length),
                })}
              >
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-stamp-batch-jobs"
                  viewHref="/stamps/jobs/{id}"
                  columns={[
                    t(locale, "common.id"),
                    t(locale, "common.quantity"),
                    t(locale, "common.status"),
                    t(locale, "common.created"),
                  ]}
                  rowIds={jobs.map((job) => job.id)}
                  rows={jobs.map((job) => [
                    <Link
                      key={`${job.id}-id`}
                      href={stampJobPath(job.id)}
                      className="page-crumb-link font-mono"
                    >
                      {job.id.slice(0, 8)}
                    </Link>,
                    formatQty(job.quantity, locale),
                    job.status ? (
                      <StatusBadge key={`${job.id}-s`} status={job.status} locale={locale} />
                    ) : (
                      "—"
                    ),
                    formatDate(job.generatedAt, locale),
                  ])}
                  empty={t(locale, "uid.batchesEmpty")}
                />
              </DetailTabTableCard>
            ) : null}

            {approved && generator && remaining > 0 && !generationActive ? (
              <DetailPanel
                title={t(locale, "uid.generateTitle")}
                description={t(locale, "stamps.generateHint")}
              >
                {policies.ok ? (
                  <>
                    {matched.length === 0 ? (
                      <p className="text-sm text-bad">{t(locale, "uid.noMatchingPolicy")}</p>
                    ) : null}
                    <UidBatchGenerateForm
                      locale={locale}
                      batch={batch}
                      policies={activePolicies}
                      defaultPolicyId={defaultPolicyId}
                      returnPath={batchPath}
                    />
                  </>
                ) : (
                  <SectionFailure locale={locale} error={policies.error} />
                )}
              </DetailPanel>
            ) : null}

            {approved && !printPoolReady ? (
              <DetailPanel
                title={t(locale, "ops.printReconciliation")}
                description={t(locale, "ops.printPoolBody")}
              >
                <p className="text-sm text-ink-soft">{t(locale, "ops.noMarksYet")}</p>
              </DetailPanel>
            ) : null}
            {printPoolReady ? (
              <Suspense fallback={<CardSkeleton />}>
                <PrintPoolPanel
                  locale={locale}
                  user={user}
                  stampBatchId={batch.id}
                  productionLineId={line?.productionLineId}
                  organizationId={order.organizationId}
                />
              </Suspense>
            ) : null}
          </>
        }
      />
    </>
  );
}

export { StampBatchHub as StampOrderBatchDetail };
