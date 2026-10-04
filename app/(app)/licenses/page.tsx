import { listLicenseTypes } from "@/lib/api/licenses";
import { listOrganizations } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllLicenseApplications,
  listAllLicenses,
  listAllProducts,
} from "@/lib/platform-lists";
import { CreateLicenseApplicationForm } from "@/components/forms/CreateLicenseApplicationForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function LicensesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [types, applications, licenses, organizations, facilities, products] =
    await Promise.all([
    query((token) => listLicenseTypes(token)),
    query((token) => listAllLicenseApplications(token, orgFilters)),
    query((token) => listAllLicenses(token, orgFilters)),
    query((token) => listOrganizations(token)),
    query((token) => listAllFacilities(token, organizationId)),
    query((token) => listAllProducts(token, organizationId)),
  ]);
  if (!applications.ok) {
    return <PageFailure locale={locale} error={applications.error} />;
  }
  if (!licenses.ok) {
    return <PageFailure locale={locale} error={licenses.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "licenses.title")}
        description={t(locale, "licenses.platformDescription")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationId ?? ""}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <div className="detail-list-shell space-y-6">
        <PageSection title={t(locale, "licenses.applications")}>
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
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
            rowIds={applications.data.map((item) => item.id)}
            viewHref="/licenses/applications/{id}"
            columns={[
              t(locale, "common.application"),
              t(locale, "common.organization"),
              t(locale, "common.type"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "licenses.emptyApps")}
            rows={applications.data.map((item) => {
              const org = orgById.get(item.organizationId);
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
                item.licenseType ?? "—",
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              ];
            })}
          />
        </PageSection>
        <PageSection title={t(locale, "licenses.issued")}>
          <DataGrid
            locale={locale}
            features={{ filters: true, edit: false }}
            exportFilename="egms-licenses"
            rowIds={licenses.data.map((item) => item.id)}
            viewHref="/licenses/{id}"
            columns={[
              t(locale, "common.license"),
              t(locale, "common.organization"),
              t(locale, "common.number"),
              t(locale, "common.status"),
            ]}
            empty={t(locale, "licenses.emptyIssued")}
            rows={licenses.data.map((item) => {
              const org = orgById.get(item.organizationId);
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
                item.licenseNumber ?? "—",
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              ];
            })}
          />
        </PageSection>
      </div>
    </>
  );
}
