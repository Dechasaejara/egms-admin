import Link from "next/link";
import { notFound } from "next/navigation";
import {
  cancelProductionRunAction,
  pauseProductionRunAction,
  resumeProductionRunAction,
  startProductionRunAction,
} from "@/lib/actions/production-runs";
import { getFacility } from "@/lib/api/facilities";
import { getProductionLine } from "@/lib/api/production-lines";
import {
  getProductionRun,
  getProductionRunReconciliation,
} from "@/lib/api/production-runs";
import { getProduct } from "@/lib/api/products";
import { CompleteProductionRunForm } from "@/components/forms/CompleteProductionRunForm";
import { productionRunProductLabel } from "@/components/forms/CreateProductionRunForm";
import { ProductionRunReconciliationPanel } from "@/components/production/ProductionRunReconciliationPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { canReadProductionRun, canUpdateProductionRun } from "@/lib/auth/permissions";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { normalizeStatus, productionRunActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductionRunDetailPage({
  params,
}: {
  params: Promise<{ id: string; lineId: string; runId: string }>;
}) {
  const [{ id: facilityId, lineId, runId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      
  const [facility, line, run] = await Promise.all([
    queryRecord((token) => getFacility(token, facilityId)),
    queryRecord((token) => getProductionLine(token, lineId)),
    queryRecord((token) => getProductionRun(token, runId)),
  ]);

  if (!facility.ok) {
    return <PageFailure locale={locale} error={facility.error} />;
  }
  if (!line.ok) {
    return <PageFailure locale={locale} error={line.error} />;
  }
  if (!run.ok) {
    return <PageFailure locale={locale} error={run.error} />;
  }

  const site = facility.data;
  const productionLine = line.data;
  const item = run.data;

  if (productionLine.facilityId !== facilityId || item.productionLineId !== lineId) {
    notFound();
  }

  const status = normalizeStatus(item.status);
  const showReconciliation = ["RUNNING", "PAUSED", "COMPLETED"].includes(status);
  const reconciliation = showReconciliation && canReadProductionRun(user)
    ? await query((token) => getProductionRunReconciliation(token, runId))
    : null;

  const product = item.product
    ? { ok: true as const, data: item.product }
    : await queryRecord((token) => getProduct(token, item.productId));

  const actions = productionRunActions(item.status);
  const canUpdate = canUpdateProductionRun(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.runNumber ?? t(locale, "productionRuns.run")}
        status={item.status}
        breadcrumbLabels={{
          [facilityId]: localizedLabel(locale, site.nameEn, site.nameAm),
          [lineId]: productionLine.name,
        }}
        meta={
          <>
            <Link
              href={`/facilities/${facilityId}/production-lines/${lineId}`}
              className="ui-link"
            >
              {productionLine.lineCode}
            </Link>
            {product.ok ? (
              <Link href={`/catalog/${item.productId}`} className="ui-link">
                {productionRunProductLabel(locale, { ...item, product: product.data })}
              </Link>
            ) : (
              <span className="font-mono">{item.productId.slice(0, 8)}</span>
            )}
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "productionRuns.runNumber")}
                  value={item.runNumber ?? item.id.slice(0, 8)}
                  mono
                />
                <DetailField
                  label={t(locale, "common.product")}
                  value={
                    product.ok ? (
                      <Link href={`/catalog/${item.productId}`} className="ui-link">
                        <BilingualName
                          en={product.data.nameEn}
                          am={product.data.nameAm}
                          locale={locale}
                        />
                      </Link>
                    ) : (
                      item.productId
                    )
                  }
                  mono={!product.ok}
                />
                <DetailField
                  label={t(locale, "productionLines.title")}
                  value={
                    <Link
                      href={`/facilities/${facilityId}/production-lines/${lineId}`}
                      className="ui-link"
                    >
                      {productionLine.name}
                    </Link>
                  }
                />
                <DetailField
                  label={t(locale, "common.facility")}
                  value={
                    <Link href={`/facilities/${facilityId}`} className="ui-link">
                      <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
                    </Link>
                  }
                />
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={item.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "productionRuns.plannedQuantity")}
                  value={formatQty(item.plannedQuantity, locale)}
                />
                <DetailField
                  label={t(locale, "productionRuns.actualQuantity")}
                  value={formatQty(item.actualQuantity, locale)}
                />
                <DetailField
                  label={t(locale, "productionRuns.startedAt")}
                  value={formatDate(item.startAt, locale)}
                />
                <DetailField
                  label={t(locale, "productionRuns.completedAt")}
                  value={formatDate(item.endAt, locale)}
                />
                <DetailField
                  label={t(locale, "common.created")}
                  value={formatDate(item.createdAt, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            {reconciliation?.ok ? (
              <ProductionRunReconciliationPanel
                locale={locale}
                reconciliation={reconciliation.data}
              />
            ) : reconciliation && !reconciliation.ok ? (
              <SectionFailure locale={locale} error={reconciliation.error} />
            ) : null}
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "productionRuns.lifecycle")}
            description={t(locale, "productionRuns.lifecycleHint")}
          >
            {canUpdate && actions.start ? (
                  <WorkflowForm
                    locale={locale}
                    action={startProductionRunAction.bind(null, facilityId, lineId, runId)}
                    label={t(locale, "productionRuns.start")}
                  />
                ) : null}
                {canUpdate && actions.pause ? (
                  <WorkflowForm
                    locale={locale}
                    action={pauseProductionRunAction.bind(null, facilityId, lineId, runId)}
                    label={t(locale, "productionRuns.pause")}
                    needsReason
                  />
                ) : null}
                {canUpdate && actions.resume ? (
                  <WorkflowForm
                    locale={locale}
                    action={resumeProductionRunAction.bind(null, facilityId, lineId, runId)}
                    label={t(locale, "productionRuns.resume")}
                  />
                ) : null}
                {canUpdate && actions.cancel ? (
                  <WorkflowForm
                    locale={locale}
                    action={cancelProductionRunAction.bind(null, facilityId, lineId, runId)}
                    label={t(locale, "actions.cancel")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {actions.complete && canUpdate ? (
                  <CompleteProductionRunForm
                    locale={locale}
                    facilityId={facilityId}
                    lineId={lineId}
                    runId={runId}
                  />
                ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
