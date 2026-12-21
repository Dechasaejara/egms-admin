import Link from "next/link";
import {
  approveFacilityAction,
  closeFacilityAction,
  suspendFacilityAction,
} from "@/lib/actions/facilities";
import { getFacility } from "@/lib/api/facilities";
import { listProductionLines } from "@/lib/api/production-lines";
import { getOrganization } from "@/lib/api/organizations";
import { CreateProductionLineForm } from "@/components/forms/CreateProductionLineForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { GeographyFields } from "@/components/ui/GeographyFields";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { HeaderFact, PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canApproveFacility,
  canCreateProductionLine,
  canReadFacility,
} from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { facilityActions, normalizeStatus } from "@/lib/workflow";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function FacilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadFacility(user)) {
    return <ForbiddenState locale={locale} />;
  }
        const facility = await queryRecord((token) => getFacility(token, id));
  if (!facility.ok) {
    return <PageFailure locale={locale} error={facility.error} />;
  }

  const site = facility.data;
  const [organization, productionLines] = await Promise.all([
    site.organizationId
      ? queryRecord((token) => getOrganization(token, site.organizationId))
      : Promise.resolve(null),
    query((token) => listProductionLines(token, id)),
  ]);

  const actions = facilityActions(site.status);
  const facilityActive = normalizeStatus(site.status) === "ACTIVE";
  const canLifecycle = canApproveFacility(user);
  const canAddLine = canCreateProductionLine(user) && facilityActive;
  const lineRows = productionLines.ok ? productionLines.data : [];

  return (
    <>
      <PageHeader
        locale={locale}
        titleEn={site.nameEn}
        titleAm={site.nameAm}
        status={site.status}
        meta={
          <>
            <HeaderFact label={t(locale, "common.type")}>{titleCase(site.type)}</HeaderFact>
            {site.code ? (
              <HeaderFact label={t(locale, "common.code")}>
                <span className="font-mono">{site.code}</span>
              </HeaderFact>
            ) : null}
            <HeaderFact label={t(locale, "common.organization")}>
              {organization?.ok ? (
                <Link href={`/organizations/${site.organizationId}`} className="ui-link">
                  <BilingualName
                    en={organization.data.legalNameEn}
                    am={organization.data.legalNameAm}
                    locale={locale}
                  />
                </Link>
              ) : (
                <span className="font-mono">{site.organizationId.slice(0, 8)}</span>
              )}
            </HeaderFact>
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.name")}
                  value={<BilingualName en={site.nameEn} am={site.nameAm} locale={locale} />}
                />
                <DetailField label={t(locale, "common.type")} value={titleCase(site.type)} />
                <DetailField
                  label={t(locale, "common.organization")}
                  value={
                    organization?.ok ? (
                      <Link href={`/organizations/${site.organizationId}`} className="ui-link">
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
                <DetailField label={t(locale, "facilities.code")} value={site.code} mono />
                <DetailField label={t(locale, "common.address")} value={site.addressLine1} />
                <GeographyFields
                  locale={locale}
                  regionId={site.regionId}
                  zoneId={site.zoneId}
                  woredaId={site.woredaId}
                  kebeleId={site.kebeleId}
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel
              title={t(locale, "productionLines.title")}
              description={t(locale, "productionLines.gridHint")}
            >
              {!productionLines.ok ? (
                <SectionFailure locale={locale} error={productionLines.error} />
              ) : (
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  mobilePrimaryColumnId="column-1"
                  exportFilename="egms-production-lines"
                  viewHref={`/facilities/${id}/production-lines/{id}`}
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
                    <StatusBadge key={`${line.id}-status`} status={line.status} locale={locale} />,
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
                    canCreateProductionLine(user)
                      ? {
                          label: t(locale, "productionLines.add"),
                          title: t(locale, "productionLines.add"),
                          form: (
                            <CreateProductionLineForm
                              locale={locale}
                              facilityId={id}
                              disabled={!facilityActive}
                            />
                          ),
                        }
                      : undefined
                  }
                />
              )}
              {canAddLine ? null : canCreateProductionLine(user) && !facilityActive ? (
                <p className="mt-3 text-sm text-ink-soft">
                  {t(locale, "productionLines.facilityNotActive")}
                </p>
              ) : null}
            </DetailPanel>
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "facilities.lifecycle")}
            description={t(locale, "facilities.lifecycleHint")}
          >
            {actions.approve && canLifecycle ? (
              <WorkflowForm
                locale={locale}
                action={approveFacilityAction.bind(null, id)}
                label={t(locale, "actions.approve")}
              />
            ) : null}
            {actions.suspend && canLifecycle ? (
              <WorkflowForm
                locale={locale}
                action={suspendFacilityAction.bind(null, id)}
                label={t(locale, "actions.suspend")}
                variant="danger"
                needsReason
              />
            ) : null}
            {actions.close && canLifecycle ? (
              <WorkflowForm
                locale={locale}
                action={closeFacilityAction.bind(null, id)}
                label={t(locale, "actions.close")}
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
