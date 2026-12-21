import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { listLicenseTypes } from "@/lib/api/licenses";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllLicenseApplications,
  listAllLicenses,
  listAllProducts,
} from "@/lib/platform-lists";
import { CreateLicenseApplicationForm } from "@/components/forms/CreateLicenseApplicationForm";
import {
  LicensesListTabNav,
  parseLicensesListView,
} from "@/components/licenses/LicensesListTabNav";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import {
  issuedLicenseSearch,
  issuedLicenseSort,
  licenseApplicationSearch,
  licenseApplicationSort,
  linkedRecordCount,
  uniqueLicenseTypes,
} from "@/lib/licenses-grid";
import { licenseTypeLabel, t } from "@/lib/i18n";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function LicensesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; view?: string }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const { view: viewParam } = params;
  const view = parseLicensesListView(viewParam);
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [types, applications, licenses, organizations, facilities, products] =
    await Promise.all([
      query((token) => listLicenseTypes(token)),
      query((token) => listAllLicenseApplications(token, orgFilters)),
      query((token) => listAllLicenses(token, orgFilters)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllFacilities(token, { organizationId })),
      query((token) => listAllProducts(token, organizationId)),
    ]);
  if (!applications.ok) {
    return <PageFailure locale={locale} error={applications.error} />;
  }
  if (!licenses.ok) {
    return <PageFailure locale={locale} error={licenses.error} />;
  }

  const applicationRows = applications.data;
  const licenseRows = licenses.data;
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const typeOptions = uniqueLicenseTypes(applicationRows, licenseRows).map((code) =>
    licenseTypeLabel(locale, code),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "licenses.title")}
        description={t(locale, "licenses.platformDescription")}
        meta={
          <span>
            {t(locale, "licenses.applications")}: {applicationRows.length} ·{" "}
            {t(locale, "licenses.issued")}: {licenseRows.length}
          </span>
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <ListPagePanel
          toolbar={
            <LicensesListTabNav
              locale={locale}
              view={view}
              organizationId={organizationId}
              applicationCount={applicationRows.length}
              issuedCount={licenseRows.length}
            />
          }
        >
          {view === "applications" ? (
            <PageListTabPanel
              panelId="licenses-panel-applications"
              tabId="applications"
            >
              <DataGrid
                locale={locale}
                features={{ ...LIST_GRID_FEATURES, edit: false }}
                exportFilename="egms-license-applications"
                create={{
                  label: t(locale, "licenses.newApplication"),
                  title: t(locale, "licenses.newApplication"),
                  description: t(locale, "licenses.createApplicationBody"),
                  form: (
                    <CreateLicenseApplicationForm
                      locale={locale}
                      organizations={organizations}
                      licenseTypes={types}
                      facilities={facilities.ok ? facilities.data : []}
                      products={products.ok ? products.data : []}
                      modal
                    />
                  ),
                }}
                rowIds={applicationRows.map((item) => item.id)}
                viewHref="/licenses/applications/{id}"
                columns={[
                  { id: "application", label: t(locale, "common.application") },
                  { id: "organization", label: t(locale, "common.organization") },
                  {
                    id: "type",
                    label: t(locale, "licenses.licenseType"),
                    filterable: true,
                    filter: "select",
                    filterOptions: typeOptions,
                  },
                  {
                    id: "facilities",
                    label: t(locale, "licenses.linkedFacilities"),
                    align: "right",
                  },
                  {
                    id: "products",
                    label: t(locale, "licenses.linkedProducts"),
                    align: "right",
                  },
                  { id: "created", label: t(locale, "common.created") },
                  { id: "updated", label: t(locale, "common.updated") },
                  {
                    id: "status",
                    label: t(locale, "common.status"),
                    filterable: true,
                    filter: "select",
                  },
                ]}
                empty={t(locale, "licenses.emptyApps")}
                rows={applicationRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  const typeLabel = item.licenseType
                    ? licenseTypeLabel(locale, item.licenseType)
                    : "—";
                  return [
                    <span key={item.id} className="font-mono font-medium">
                      {item.id.slice(0, 8)}
                    </span>,
                    <BilingualName
                      key={`${item.id}-o`}
                      en={org?.legalNameEn ?? item.organizationId}
                      am={org?.legalNameAm}
                      locale={locale}
                    />,
                    typeLabel,
                    linkedRecordCount(item.facilityIds),
                    linkedRecordCount(item.productIds),
                    formatDate(item.createdAt, locale),
                    formatDate(item.updatedAt, locale),
                    <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
                  ];
                })}
                searchValues={applicationRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  return licenseApplicationSearch(locale, item, {
                    en: org?.legalNameEn,
                    am: org?.legalNameAm,
                  });
                })}
                sortValues={applicationRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  return licenseApplicationSort(locale, item, org?.legalNameEn);
                })}
              />
            </PageListTabPanel>
          ) : (
            <PageListTabPanel panelId="licenses-panel-issued" tabId="issued">
              <DataGrid
                locale={locale}
                features={{ ...LIST_GRID_FEATURES, edit: false }}
                exportFilename="egms-licenses"
                rowIds={licenseRows.map((item) => item.id)}
                viewHref="/licenses/{id}"
                columns={[
                  { id: "license", label: t(locale, "licenses.licenseNumber") },
                  { id: "organization", label: t(locale, "common.organization") },
                  {
                    id: "type",
                    label: t(locale, "licenses.licenseType"),
                    filterable: true,
                    filter: "select",
                    filterOptions: typeOptions,
                  },
                  { id: "application", label: t(locale, "licenses.applicationId") },
                  { id: "issued", label: t(locale, "common.issued") },
                  { id: "expires", label: t(locale, "common.expires") },
                  {
                    id: "status",
                    label: t(locale, "common.status"),
                    filterable: true,
                    filter: "select",
                  },
                ]}
                empty={t(locale, "licenses.emptyIssued")}
                rows={licenseRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  const typeLabel = item.licenseType
                    ? licenseTypeLabel(locale, item.licenseType)
                    : "—";
                  return [
                    <span key={item.id} className="font-mono font-medium">
                      {item.licenseNumber ?? item.id.slice(0, 8)}
                    </span>,
                    <BilingualName
                      key={`${item.id}-o`}
                      en={org?.legalNameEn ?? item.organizationId}
                      am={org?.legalNameAm}
                      locale={locale}
                    />,
                    typeLabel,
                    item.applicationId ? (
                      <Link
                        key={`${item.id}-app`}
                        href={`/licenses/applications/${item.applicationId}`}
                        className="page-crumb-link font-mono"
                      >
                        {item.applicationId.slice(0, 8)}
                      </Link>
                    ) : (
                      "—"
                    ),
                    formatDate(item.issuedAt, locale),
                    formatDate(item.expiresAt, locale),
                    <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
                  ];
                })}
                searchValues={licenseRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  return issuedLicenseSearch(locale, item, {
                    en: org?.legalNameEn,
                    am: org?.legalNameAm,
                  });
                })}
                sortValues={licenseRows.map((item) => {
                  const org = orgById.get(item.organizationId);
                  return issuedLicenseSort(locale, item, org?.legalNameEn);
                })}
              />
            </PageListTabPanel>
          )}
        </ListPagePanel>
      </PageListShell>
    </>
  );
}
