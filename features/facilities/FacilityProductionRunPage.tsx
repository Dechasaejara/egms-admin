import Link from "next/link";
import {
  cancelProductionRunAction,
  pauseProductionRunAction,
  resumeProductionRunAction,
  startProductionRunAction,
} from "@/lib/actions/production-runs";
import type { AuthUser } from "@/lib/api/types";
import { CompleteProductionRunForm } from "@/components/forms/CompleteProductionRunForm";
import { productionRunProductLabel } from "@/features/facilities/forms/CreateProductionRunForm";
import { loadFacilityProductionRunModel } from "@/features/facilities/load-facility-production-run";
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
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { productionRunActions } from "@/lib/workflow";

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
                {productionRunProductLabel(locale, {
                  ...item,
                  product: product.data,
                })}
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
          </LifecycleAside>
        }
      />
    </>
  );
}
