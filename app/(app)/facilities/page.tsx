import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getRegions } from "@/lib/api/reference";
import { listAllFacilities } from "@/lib/platform-lists";
import { CreateFacilityForm } from "@/components/forms/CreateFacilityForm";
import { EditFacilityForm } from "@/components/forms/EditFacilityForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { query, queryPublic } from "@/lib/query";

export default async function FacilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [params, { locale }] = await Promise.all([searchParams, loadPageBootstrap()]);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const [facilities, organizations, regions] = await Promise.all([
    query((token) => listAllFacilities(token, organizationId)),
    query((token) => listOrganizationsForScopePicker(token)),
    queryPublic(() => getRegions()),
  ]);
  if (!facilities.ok) {
    return <PageFailure locale={locale} error={facilities.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.title")}
        description={t(locale, "facilities.platformDescription")}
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
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          exportFilename="egms-facilities"
          create={
            regions.ok
              ? {
                  label: t(locale, "facilities.add"),
                  title: t(locale, "facilities.add"),
                  description: t(locale, "facilities.platformDescription"),
                  form: (
                    <CreateFacilityForm
                      locale={locale}
                      organizations={organizations}
                      regions={regions.data}
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "facilities.editTitle"),
            description: t(locale, "facilities.editBody"),
            forms: Object.fromEntries(
              facilities.data.map((facility) => [
                facility.id,
                <EditFacilityForm
                  key={facility.id}
                  locale={locale}
                  organizations={organizations}
                  facility={facility}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={facilities.data.map((facility) => facility.id)}
          viewHref="/facilities/{id}"
          searchValues={facilities.data.map((facility) => {
            const org = orgById.get(facility.organizationId);
            return [
              facility.nameEn,
              facility.nameAm,
              facility.type,
              facility.status,
              facility.addressLine1,
              org?.legalNameEn,
              org?.legalNameAm,
              org?.tin,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          columns={[
            t(locale, "common.name"),
            t(locale, "common.organization"),
            t(locale, "common.type"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "facilities.empty")}
          rows={facilities.data.map((facility) => {
            const org = orgById.get(facility.organizationId);
            return [
              <BilingualName
                key={facility.id}
                en={facility.nameEn}
                am={facility.nameAm}
                locale={locale}
              />,
              <BilingualName
                key={`${facility.id}-o`}
                en={org?.legalNameEn ?? facility.organizationId}
                am={org?.legalNameAm}
                locale={locale}
              />,
              titleCase(facility.type),
              <StatusBadge key={`${facility.id}-s`} status={facility.status} locale={locale} />,
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
