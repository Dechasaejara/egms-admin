import Link from "next/link";
import { notFound } from "next/navigation";
import {
  commissionProductionLineAction,
  decommissionProductionLineAction,
  reactivateProductionLineAction,
  suspendProductionLineAction,
} from "@/lib/actions/production-lines";
import { getFacility } from "@/lib/api/facilities";
import { getProductionLine } from "@/lib/api/production-lines";
import { listProductionRuns } from "@/lib/api/production-runs";
import { listProducts } from "@/lib/api/products";
import {
  CreateProductionRunForm,
  productionRunProductLabel,
} from "@/components/forms/CreateProductionRunForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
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
import {
  canCreateProductionRun,
  canUpdateProductionLine,
} from "@/lib/auth/permissions";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { LinePrintersPanel } from "@/components/operations/LinePrintersPanel";
import { normalizeStatus, productionLineActions } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductionLineDetailPage({
  params,
}: {
  params: Promise<{ id: string; lineId: string }>;
}) {
  const [{ id: facilityId, lineId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      
  const [facility, line] = await Promise.all([
    queryRecord((token) => getFacility(token, facilityId)),
    queryRecord((token) => getProductionLine(token, lineId)),
  ]);

  if (!facility.ok) {
    return <PageFailure locale={locale} error={facility.error} />;
  }
  if (!line.ok) {
    return <PageFailure locale={locale} error={line.error} />;
  }

  const site = facility.data;
  const item = line.data;
  if (item.facilityId !== facilityId) {
    notFound();
  }

  const lineActive = normalizeStatus(item.status) === "ACTIVE";
  const lineCommissioned = Boolean(item.commissionedAt);
  const [productionRuns, products] = await Promise.all([
    query((token) => listProductionRuns(token, lineId)),
    lineActive
      ? query((token) => listProducts(token, site.organizationId, { status: "ACTIVE" }))
      : Promise.resolve({ ok: true as const, data: [] }),
  ]);

  const actions = productionLineActions(item.status);
  const canUpdate = canUpdateProductionLine(user);
  const canAddRun = canCreateProductionRun(user) && lineActive;
  const runRows = productionRuns.ok ? productionRuns.data : [];
  const activeProducts = products.ok ? products.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.name}
        status={item.status}
        breadcrumbLabels={{
          [facilityId]: localizedLabel(locale, site.nameEn, site.nameAm),
        }}
        meta={
          <>
            <Link href={`/facilities/${facilityId}`} className="ui-link">
              <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
            </Link>
            <span className="font-mono">{item.lineCode}</span>
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.name")} value={item.name} />
                <DetailField
                  label={t(locale, "productionLines.lineCode")}
                  value={item.lineCode}
                  mono
                />
                <DetailField label={t(locale, "common.description")} value={item.description} />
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
                  label={t(locale, "productionLines.commissionedAt")}
                  value={formatDate(item.commissionedAt, locale)}
                />
                <DetailField
                  label={t(locale, "common.created")}
                  value={formatDate(item.createdAt, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel
              title={t(locale, "productionRuns.title")}
              description={t(locale, "productionRuns.gridHint")}
            >
              {!productionRuns.ok ? (
                <SectionFailure locale={locale} error={productionRuns.error} />
              ) : (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  exportFilename="egms-production-runs"
                  viewHref={`/facilities/${facilityId}/production-lines/${lineId}/runs/{id}`}
                  mobilePrimaryColumnId="column-1"
                  columns={[
                    t(locale, "productionRuns.runNumber"),
                    t(locale, "common.product"),
                    t(locale, "productionRuns.plannedQuantity"),
                    t(locale, "common.status"),
                    t(locale, "productionRuns.startedAt"),
                  ]}
                  rowIds={runRows.map((run) => run.id)}
                  rows={runRows.map((run) => [
                    <span key={`${run.id}-number`} className="font-mono">
                      {run.runNumber ?? run.id.slice(0, 8)}
                    </span>,
                    productionRunProductLabel(locale, run),
                    formatQty(run.plannedQuantity, locale),
                    <StatusBadge key={`${run.id}-status`} status={run.status} locale={locale} />,
                    formatDate(run.startAt, locale),
                  ])}
                  searchValues={runRows.map((run) =>
                    [
                      run.runNumber,
                      run.id,
                      run.product?.nameEn,
                      run.product?.nameAm,
                      run.productId,
                      run.status,
                    ]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={runRows.map((run) => ({
                    run: run.runNumber ?? run.id,
                    product: run.product?.nameEn ?? run.productId,
                    planned: run.plannedQuantity,
                    status: run.status,
                    started: run.startAt,
                  }))}
                  empty={t(locale, "productionRuns.empty")}
                  create={
                    canCreateProductionRun(user)
                      ? {
                          label: t(locale, "productionRuns.add"),
                          title: t(locale, "productionRuns.add"),
                          form: (
                            <CreateProductionRunForm
                              locale={locale}
                              facilityId={facilityId}
                              lineId={lineId}
                              products={activeProducts}
                              disabled={!lineActive}
                            />
                          ),
                        }
                      : undefined
                  }
                />
              )}
              {canAddRun ? null : canCreateProductionRun(user) && !lineActive ? (
                <p className="mt-3 text-sm text-ink-soft">
                  {t(locale, "productionRuns.lineNotActive")}
                </p>
              ) : null}
            </DetailPanel>

            <LinePrintersPanel
              locale={locale}
              user={user}
              facilityId={facilityId}
              productionLineId={lineId}
              lineCommissioned={lineCommissioned}
            />
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "productionLines.lifecycle")}
            description={t(locale, "productionLines.lifecycleHint")}
          >
            {canUpdate && actions.commission ? (
                  <WorkflowForm
                    locale={locale}
                    action={commissionProductionLineAction.bind(null, facilityId, lineId)}
                    label={t(locale, "productionLines.commission")}
                  />
                ) : null}
                {canUpdate && actions.suspend ? (
                  <WorkflowForm
                    locale={locale}
                    action={suspendProductionLineAction.bind(null, facilityId, lineId)}
                    label={t(locale, "actions.suspend")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
                {canUpdate && actions.reactivate ? (
                  <WorkflowForm
                    locale={locale}
                    action={reactivateProductionLineAction.bind(null, facilityId, lineId)}
                    label={t(locale, "actions.reactivate")}
                  />
                ) : null}
                {canUpdate && actions.decommission ? (
                  <WorkflowForm
                    locale={locale}
                    action={decommissionProductionLineAction.bind(null, facilityId, lineId)}
                    label={t(locale, "productionLines.decommission")}
                    variant="danger"
                    needsReason
                  />
                ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
