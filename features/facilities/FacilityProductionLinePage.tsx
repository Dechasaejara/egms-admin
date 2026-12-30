import Link from "next/link";
import {
  commissionProductionLineAction,
  decommissionProductionLineAction,
  reactivateProductionLineAction,
  suspendProductionLineAction,
} from "@/lib/actions/production-lines";
import type { AuthUser } from "@/lib/api/types";
import {
  CreateProductionRunForm,
  productionRunProductLabel,
} from "@/features/facilities/forms/CreateProductionRunForm";
import { loadFacilityProductionLineModel } from "@/features/facilities/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate, formatQty, localizedLabel, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { LinePrintersPanel } from "@/features/operations/components/LinePrintersPanel";
import { normalizeStatus, productionLineActions } from "@/features/workflows/workflow";

export async function FacilityProductionLinePage({
  locale,
  actor,
  facilityId,
  lineId,
}: {
  locale: Locale;
  actor: AuthUser;
  facilityId: string;
  lineId: string;
}) {
  const model = await loadFacilityProductionLineModel(facilityId, lineId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const site = model.data.facility;
  const item = model.data.line;
  const lineActive = normalizeStatus(item.status) === "ACTIVE";
  const lineCommissioned = Boolean(item.commissionedAt);
  const actions = productionLineActions(item.status);
  const canAddRun = model.data.canCreateRun && lineActive;
  const runRows = model.data.productionRuns.ok
    ? model.data.productionRuns.data
    : [];
  const activeProducts = model.data.products.ok ? model.data.products.data : [];
  const facilityTitle = localizedLabel(locale, site.nameEn, site.nameAm);
  const entityCode = item.lineCode ?? lineId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/facilities/${facilityId}`}
        parentLabel={facilityTitle}
        currentLabel={item.name}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="line"
        ariaLabel={t(locale, "common.entitySummary")}
        title={item.name}
        subtitle={
          <Link href={`/facilities/${facilityId}`} className="ui-link">
            <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
          </Link>
        }
        verified={lineActive}
        verifiedLabel={t(locale, "common.verified")}
        status={item.status}
        meta={[
          {
            id: "code",
            label: t(locale, "productionLines.lineCode"),
            value: item.lineCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: (
              <Link href={`/facilities/${facilityId}`} className="ui-link">
                <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
              </Link>
            ),
            icon: "facility",
          },
          {
            id: "commissioned",
            label: t(locale, "productionLines.commissionedAt"),
            value: formatDate(item.commissionedAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="line-overview"
              title={t(locale, "detail.profile")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "productionLines.gridHint")}
                    icon="line"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="line"
                        label={t(locale, "common.name")}
                        value={item.name}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "productionLines.lineCode")}
                        value={item.lineCode}
                        mono
                      />
                      <DetailField
                        label={t(locale, "common.description")}
                        value={item.description}
                      />
                      <DetailField
                        icon="facility"
                        label={t(locale, "common.facility")}
                        value={
                          <Link href={`/facilities/${facilityId}`} className="ui-link">
                            <BilingualName
                              en={site.nameEn}
                              am={site.nameAm}
                              locale={locale}
                            />
                          </Link>
                        }
                      />
                      <DetailField
                        label={t(locale, "common.status")}
                        value={<StatusBadge status={item.status} locale={locale} />}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "productionLines.commissionedAt")}
                        value={formatDate(item.commissionedAt, locale)}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "common.created")}
                        value={formatDate(item.createdAt, locale)}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "productionLines.lifecycle")}
                    description={t(locale, "productionLines.lifecycleHint")}
                    status={item.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(item.status ?? "")}</strong>
                      </>
                    }
                  >
                    {model.data.canUpdate && actions.commission ? (
                      <WorkflowForm
                        locale={locale}
                        action={commissionProductionLineAction.bind(
                          null,
                          facilityId,
                          lineId,
                        )}
                        label={t(locale, "productionLines.commission")}
                      />
                    ) : null}
                    {model.data.canUpdate && actions.suspend ? (
                      <WorkflowForm
                        locale={locale}
                        action={suspendProductionLineAction.bind(
                          null,
                          facilityId,
                          lineId,
                        )}
                        label={t(locale, "actions.suspend")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                    {model.data.canUpdate && actions.reactivate ? (
                      <WorkflowForm
                        locale={locale}
                        action={reactivateProductionLineAction.bind(
                          null,
                          facilityId,
                          lineId,
                        )}
                        label={t(locale, "actions.reactivate")}
                      />
                    ) : null}
                    {model.data.canUpdate && actions.decommission ? (
                      <WorkflowForm
                        locale={locale}
                        action={decommissionProductionLineAction.bind(
                          null,
                          facilityId,
                          lineId,
                        )}
                        label={t(locale, "productionLines.decommission")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="line-runs"
              title={t(locale, "productionRuns.title")}
              description={t(locale, "productionRuns.gridHint")}
              tabIcon="record"
              recordsLabel={
                model.data.productionRuns.ok
                  ? t(locale, "common.recordsShown", {
                      count: String(runRows.length),
                    })
                  : undefined
              }
            >
              {!model.data.productionRuns.ok ? (
                <SectionFailure
                  locale={locale}
                  error={model.data.productionRuns.error}
                />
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
                    <StatusBadge
                      key={`${run.id}-status`}
                      status={run.status}
                      locale={locale}
                    />,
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
                    model.data.canCreateRun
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
              {canAddRun ? null : model.data.canCreateRun && !lineActive ? (
                <p className="mt-3 px-6 pb-4 text-sm text-ink-soft">
                  {t(locale, "productionRuns.lineNotActive")}
                </p>
              ) : null}
            </DetailTabTableCard>

            <LinePrintersPanel
              locale={locale}
              user={actor}
              facilityId={facilityId}
              productionLineId={lineId}
              lineCommissioned={lineCommissioned}
            />
          </>
        }
      />
    </>
  );
}