import Link from "next/link";
import {
  approveFacilityAction,
  closeFacilityAction,
  suspendFacilityAction,
} from "@/features/facilities/actions";
import { CreateProductionLineForm } from "@/features/facilities/forms/CreateProductionLineForm";
import { FacilityEditButton } from "@/features/facilities/forms/FacilityEditButton";
import type { FacilityDetailModel } from "@/features/facilities/api";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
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
import { GeographyFields } from "@/components/ui/GeographyFields";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import type { Organization } from "@/lib/api/types";
import { formatDate, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import type { QueryResult } from "@/lib/query";
import { facilityActions, normalizeStatus } from "@/features/workflows/workflow";

function formatGps(latitude?: number, longitude?: number) {
  if (latitude == null || longitude == null) return undefined;
  const ns = latitude >= 0 ? "N" : "S";
  const ew = longitude >= 0 ? "E" : "W";
  return `${Math.abs(latitude).toFixed(4)}° ${ns}, ${Math.abs(longitude).toFixed(4)}° ${ew}`;
}

export function FacilityDetailView({
  locale,
  facilityId,
  model,
}: {
  locale: Locale;
  facilityId: string;
  model: FacilityDetailModel;
}) {
  const site = model.facility;
  const organization = model.organization;
  const productionLines = model.productionLines;
  const actions = facilityActions(site.status);
  const facilityActive = normalizeStatus(site.status) === "ACTIVE";
  const canAddLine = model.canCreateLine && facilityActive;
  const lineRows = productionLines.ok ? productionLines.data : [];
  const activeLines = lineRows.filter(
    (line) => normalizeStatus(line.status) === "ACTIVE",
  ).length;
  const entityCode = site.code ?? facilityId.slice(0, 8);
  const title =
    locale === "am" ? site.nameAm || site.nameEn : site.nameEn || site.nameAm;
  const orgName = organization?.ok
    ? locale === "am"
      ? organization.data.legalNameAm || organization.data.legalNameEn
      : organization.data.legalNameEn || organization.data.legalNameAm
    : site.organizationId.slice(0, 8);
  const orgList: QueryResult<Organization[]> = organization?.ok
    ? { ok: true, data: [organization.data] }
    : { ok: true, data: [] };

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/facilities"
        parentLabel={t(locale, "facilities.title")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="facility"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />
        }
        subtitle={
          organization?.ok ? (
            <Link href={`/organizations/${site.organizationId}`} className="ui-link">
              <BilingualName
                en={organization.data.legalNameEn}
                am={organization.data.legalNameAm}
                locale={locale}
              />
            </Link>
          ) : (
            orgName
          )
        }
        verified={facilityActive}
        verifiedLabel={t(locale, "common.verified")}
        status={site.status}
        actions={
          model.canUpdate ? (
            <FacilityEditButton
              locale={locale}
              facility={site}
              organizations={orgList}
            />
          ) : undefined
        }
        meta={[
          {
            id: "code",
            label: t(locale, "facilities.code"),
            value: site.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "org",
            label: t(locale, "common.parentOrg"),
            value: organization?.ok ? (
              <Link
                href={`/organizations/${site.organizationId}`}
                className="ui-link font-mono"
              >
                {organization.data.organizationCode ??
                  site.organizationId.slice(0, 8)}
              </Link>
            ) : (
              site.organizationId.slice(0, 8)
            ),
            icon: "org",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "common.facilityType"),
            value: titleCase(site.type),
            icon: "facility",
          },
          {
            id: "address",
            label: t(locale, "facilities.address"),
            value: site.addressLine1,
            icon: "pin",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "lines",
            label: t(locale, "common.productionLinesActive"),
            value: productionLines.ok ? activeLines : "—",
            tone: "primary",
            icon: "line",
            tabId: "facility-lines",
          },
          {
            id: "total-lines",
            label: t(locale, "productionLines.title"),
            value: productionLines.ok ? lineRows.length : "—",
            tone: "blue",
            icon: "facility",
            tabId: "facility-lines",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="facility-overview"
              title={t(locale, "facilities.overviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "facilities.overviewTitle")}
                    description={t(locale, "facilities.overviewHint")}
                    icon="facility"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="org"
                        label={t(locale, "common.organization")}
                        value={
                          organization?.ok ? (
                            <Link
                              href={`/organizations/${site.organizationId}`}
                              className="ui-link"
                            >
                              <BilingualName
                                en={organization.data.legalNameEn}
                                am={organization.data.legalNameAm}
                                locale={locale}
                              />
                            </Link>
                          ) : (
                            site.organizationId
                          )
                        }
                        mono={!organization?.ok}
                      />
                      <DetailField
                        icon="facility"
                        label={t(locale, "common.type")}
                        value={titleCase(site.type)}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "facilities.code")}
                        value={site.code}
                        mono
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "facilities.address")}
                        value={site.addressLine1}
                      />
                      <GeographyFields
                        locale={locale}
                        regionId={site.regionId}
                        zoneId={site.zoneId}
                        woredaId={site.woredaId}
                        kebeleId={site.kebeleId}
                      />
                      <DetailField
                        icon="pin"
                        label={t(locale, "common.gpsCoordinates")}
                        value={formatGps(site.latitude, site.longitude)}
                        mono
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "facilities.lifecycle")}
                    description={t(locale, "facilities.lifecycleHint")}
                    status={site.status}
                    statusMessage={
                      <>
                        {t(locale, "facilities.statusCurrently")}{" "}
                        <strong>{titleCase(site.status ?? "")}</strong>
                      </>
                    }
                  >
                    {actions.approve && model.canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={approveFacilityAction.bind(null, facilityId)}
                        label={t(locale, "actions.approve")}
                      />
                    ) : null}
                    {actions.suspend && model.canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={suspendFacilityAction.bind(null, facilityId)}
                        label={t(locale, "actions.suspend")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                    {actions.close && model.canApprove ? (
                      <WorkflowForm
                        locale={locale}
                        action={closeFacilityAction.bind(null, facilityId)}
                        label={t(locale, "actions.close")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="facility-lines"
              title={t(locale, "productionLines.title")}
              description={t(locale, "productionLines.gridHint")}
              tabIcon="line"
              recordsLabel={
                productionLines.ok
                  ? t(locale, "common.recordsShown", {
                      count: String(lineRows.length),
                    })
                  : undefined
              }
            >
              {!productionLines.ok ? (
                <SectionFailure locale={locale} error={productionLines.error} />
              ) : (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  mobilePrimaryColumnId="column-1"
                  exportFilename="egms-production-lines"
                  viewHref={`/facilities/${facilityId}/production-lines/{id}`}
                  columns={[
                    t(locale, "productionLines.lineCode"),
                    t(locale, "common.name"),
                    t(locale, "common.status"),
                    t(locale, "productionLines.commissionedAt"),
                  ]}
                  rowIds={lineRows.map((line) => line.id)}
                  rows={lineRows.map((line) => [
                    <span key={`${line.id}-code`} className="font-mono">
                      {line.lineCode}
                    </span>,
                    line.name,
                    <StatusBadge
                      key={`${line.id}-status`}
                      status={line.status}
                      locale={locale}
                    />,
                    formatDate(line.commissionedAt, locale),
                  ])}
                  searchValues={lineRows.map((line) =>
                    [line.lineCode, line.name, line.description, line.status]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={lineRows.map((line) => ({
                    code: line.lineCode,
                    name: line.name,
                    status: line.status,
                    commissioned: line.commissionedAt,
                  }))}
                  empty={t(locale, "productionLines.empty")}
                  create={
                    model.canCreateLine
                      ? {
                          label: t(locale, "productionLines.add"),
                          title: t(locale, "productionLines.add"),
                          form: (
                            <CreateProductionLineForm
                              locale={locale}
                              facilityId={facilityId}
                              disabled={!facilityActive}
                            />
                          ),
                        }
                      : undefined
                  }
                />
              )}
              {canAddLine ? null : model.canCreateLine && !facilityActive ? (
                <p className="mt-3 px-6 pb-4 text-sm text-ink-soft">
                  {t(locale, "productionLines.facilityNotActive")}
                </p>
              ) : null}
            </DetailTabTableCard>
          </>
        }
      />
    </>
  );
}
