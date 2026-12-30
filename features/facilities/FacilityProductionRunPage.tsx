import Link from "next/link";
import {
  cancelProductionRunAction,
  pauseProductionRunAction,
  resumeProductionRunAction,
  startProductionRunAction,
} from "@/lib/actions/production-runs";
import type { AuthUser } from "@/lib/api/types";
import { CompleteProductionRunForm } from "@/features/facilities/forms/CompleteProductionRunForm";
import { loadFacilityProductionRunModel } from "@/features/facilities/api";
import { ProductionRunReconciliationPanel } from "@/features/production/components/ProductionRunReconciliationPanel";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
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
import { formatDate, formatQty, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { productionRunActions } from "@/features/workflows/workflow";

export async function FacilityProductionRunPage({
  locale,
  actor,
  facilityId,
  lineId,
  runId,
}: {
  locale: Locale;
  actor: AuthUser;
  facilityId: string;
  lineId: string;
  runId: string;
}) {
  const model = await loadFacilityProductionRunModel(
    facilityId,
    lineId,
    runId,
    actor,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const site = model.data.facility;
  const productionLine = model.data.line;
  const item = model.data.run;
  const product = model.data.product;
  const reconciliation = model.data.reconciliation;
  const actions = productionRunActions(item.status);
  const canUpdate = model.data.canUpdate;
  const runTitle = item.runNumber ?? t(locale, "productionRuns.run");
  const entityCode = item.runNumber ?? runId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/facilities/${facilityId}/production-lines/${lineId}`}
        parentLabel={productionLine.name}
        currentLabel={runTitle}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={runTitle}
        subtitle={
          <Link
            href={`/facilities/${facilityId}/production-lines/${lineId}`}
            className="ui-link font-mono"
          >
            {productionLine.lineCode}
          </Link>
        }
        status={item.status}
        meta={[
          {
            id: "product",
            label: t(locale, "common.product"),
            value: product.ok ? (
              <Link href={`/catalog/${item.productId}`} className="ui-link">
                <BilingualName
                  en={product.data.nameEn}
                  am={product.data.nameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              item.productId.slice(0, 8)
            ),
            icon: "product",
            mono: !product.ok,
          },
          {
            id: "planned",
            label: t(locale, "productionRuns.plannedQuantity"),
            value: formatQty(item.plannedQuantity, locale),
            icon: "gauge",
          },
          {
            id: "started",
            label: t(locale, "productionRuns.startedAt"),
            value: formatDate(item.startAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="run-overview"
              title={t(locale, "detail.profile")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "productionRuns.gridHint")}
                    icon="record"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "productionRuns.runNumber")}
                        value={item.runNumber ?? item.id.slice(0, 8)}
                        mono
                      />
                      <DetailField
                        icon="product"
                        label={t(locale, "common.product")}
                        value={
                          product.ok ? (
                            <Link
                              href={`/catalog/${item.productId}`}
                              className="ui-link"
                            >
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
                        icon="line"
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
                        icon="gauge"
                        label={t(locale, "productionRuns.plannedQuantity")}
                        value={formatQty(item.plannedQuantity, locale)}
                      />
                      <DetailField
                        label={t(locale, "productionRuns.actualQuantity")}
                        value={formatQty(item.actualQuantity, locale)}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "productionRuns.startedAt")}
                        value={formatDate(item.startAt, locale)}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "productionRuns.completedAt")}
                        value={formatDate(item.endAt, locale)}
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
                    title={t(locale, "productionRuns.lifecycle")}
                    description={t(locale, "productionRuns.lifecycleHint")}
                    status={item.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(item.status ?? "")}</strong>
                      </>
                    }
                  >
                    {canUpdate && actions.start ? (
                      <WorkflowForm
                        locale={locale}
                        action={startProductionRunAction.bind(
                          null,
                          facilityId,
                          lineId,
                          runId,
                        )}
                        label={t(locale, "productionRuns.start")}
                      />
                    ) : null}
                    {canUpdate && actions.pause ? (
                      <WorkflowForm
                        locale={locale}
                        action={pauseProductionRunAction.bind(
                          null,
                          facilityId,
                          lineId,
                          runId,
                        )}
                        label={t(locale, "productionRuns.pause")}
                        reasonField={false}
                      />
                    ) : null}
                    {canUpdate && actions.resume ? (
                      <WorkflowForm
                        locale={locale}
                        action={resumeProductionRunAction.bind(
                          null,
                          facilityId,
                          lineId,
                          runId,
                        )}
                        label={t(locale, "productionRuns.resume")}
                      />
                    ) : null}
                    {canUpdate && actions.cancel ? (
                      <WorkflowForm
                        locale={locale}
                        action={cancelProductionRunAction.bind(
                          null,
                          facilityId,
                          lineId,
                          runId,
                        )}
                        label={t(locale, "actions.cancel")}
                        variant="danger"
                        reasonField={false}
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
                  </DetailLifecyclePanel>
                }
              />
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
      />
    </>
  );
}