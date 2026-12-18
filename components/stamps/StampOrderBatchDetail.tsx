import Link from "next/link";
import { Suspense } from "react";
import { getStampBatchGeneration } from "@/lib/api/stamps";
import { listUidPolicies } from "@/lib/api/uid";
import type { AuthUser, StampOrder, StampOrderItem } from "@/lib/api/types";
import { stampOrderItemTitle } from "@/components/stamps/StampOrderGrids";
import {
  StampBreadcrumb,
  StampHierarchyRail,
} from "@/components/stamps/StampHierarchyRail";
import { PrintPoolPanel } from "@/components/stamps/PrintPoolPanel";
import { StampBatchGenerationPanel } from "@/components/stamps/StampBatchGenerationPanel";
import { UidBatchGenerateForm } from "@/components/uid/UidBatchGenerateForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { HeaderFact, PageHeader } from "@/components/ui/PageHeader";
import { StampGenerationChunkProgress } from "@/components/stamps/StampGenerationChunkProgress";
import { getOrganization } from "@/lib/api/organizations";
import {
  buildChunkProgressView,
  generationProgressVisible,
} from "@/lib/stamp-chunk-progress";
import { CardSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canCreateUid } from "@/lib/auth/permissions";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { query } from "@/lib/query";
import { inventoryListHref } from "@/components/inventory/InventoryListTabNav";
import {
  stampBatchPath,
  stampBatchesListPath,
  stampHierarchyCrumbs,
  stampJobPath,
  stampOrderPath,
} from "@/lib/stamp-nav";
import {
  stampBatchGenerationPolling,
  type UidGenerationJobRef,
} from "@/lib/uid-batch";
import { matchingUidPolicies, pickUidPolicy } from "@/lib/uid-policy";
import { normalizeStatus, remainingIssueQty } from "@/lib/workflow";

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

  return (
    <>
      <StampBreadcrumb locale={locale} crumbs={crumbs} />
      <PageHeader
        locale={locale}
        title={batch.batchNumber ?? t(locale, "stamps.batch")}
        status={batch.status}
        breadcrumb={false}
        meta={
          <>
            <HeaderFact label={t(locale, "common.organization")}>
              {organization?.ok ? (
                <Link href={`/organizations/${order.organizationId}`} className="ui-link">
                  <BilingualName
                    en={organization.data.legalNameEn}
                    am={organization.data.legalNameAm}
                    locale={locale}
                  />
                </Link>
              ) : (
                <span className="font-mono">{order.organizationId.slice(0, 8)}</span>
              )}
            </HeaderFact>
            {order.facility || order.facilityId ? (
              <HeaderFact label={t(locale, "common.facility")}>
                {order.facility ? (
                  <Link href={`/facilities/${order.facilityId}`} className="ui-link">
                    <BilingualName
                      en={order.facility.nameEn}
                      am={order.facility.nameAm}
                      locale={locale}
                    />
                  </Link>
                ) : (
                  <span className="font-mono">{order.facilityId?.slice(0, 8)}</span>
                )}
              </HeaderFact>
            ) : null}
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
          </>
        }
      />
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "stamps.order")}
                  value={
                    <Link href={stampOrderPath(order.id)} className="page-crumb-link">
                      {order.orderNumber ?? order.id.slice(0, 8)}
                    </Link>
                  }
                />
                {line ? (
                  <DetailField
                    label={t(locale, "stamps.line")}
                    value={stampOrderItemTitle(locale, line)}
                  />
                ) : null}
                <DetailField
                  label={t(locale, "common.batch")}
                  value={batch.batchNumber ?? batch.id}
                  mono
                />
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={batch.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "common.quantity")}
                  value={formatQty(batch.quantity, locale)}
                />
                <DetailField
                  label={t(locale, "common.issuedQty")}
                  value={formatQty(batch.issuedQuantity, locale)}
                />
                <DetailField
                  label={t(locale, "common.remaining")}
                  value={formatQty(remaining, locale)}
                />
                {line?.product ? (
                  <DetailField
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
                  <DetailField label={t(locale, "common.product")} value={line.productId} mono />
                ) : null}
                {line?.markingType ? (
                  <DetailField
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
                    label={t(locale, "common.markingType")}
                    value={line.markingTypeId}
                    mono
                  />
                ) : null}
                <DetailField
                  label={t(locale, "common.expires")}
                  value={formatDate(batch.expiresAt, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            {generationProgress ? (
              <StampBatchGenerationPanel
                locale={locale}
                batch={batch}
                progress={generationProgress}
              />
            ) : null}

            {jobs.length ? (
              <DetailPanel
                title={t(locale, "uid.generationJob")}
                description={t(locale, "stamps.childGridHint")}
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
              </DetailPanel>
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
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "stamps.lifecycle")}
            description={t(locale, "stamps.workflowAside")}
          >
            {!approved ? (
              <LifecycleNextStep>
                <p className="text-sm text-ink-soft">{t(locale, "stamps.generateAfterApprove")}</p>
                <Link href={stampOrderPath(order.id)} className="btn btn-ghost">
                  {t(locale, "stamps.backToOrder")}
                </Link>
              </LifecycleNextStep>
            ) : null}
            {approved && remaining > 0 && generator ? (
              <LifecycleNextStep>
                <p className="text-sm text-ink-soft">{t(locale, "uid.batchesGenerateHint")}</p>
                <Link href={stampBatchesListPath()} className="btn btn-ghost">
                  {t(locale, "nav.issueUids")}
                </Link>
              </LifecycleNextStep>
            ) : null}
            {approved && remaining <= 0 ? (
              <LifecycleNextStep>
                <p className="text-sm text-ink-soft">{t(locale, "stamps.batchFullyIssued")}</p>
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
          </LifecycleAside>
        }
      />
    </>
  );
}

export { StampBatchHub as StampOrderBatchDetail };
