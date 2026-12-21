import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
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
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { facilityStatusFacetOptions, facilityTypeFacetOptions } from "@/lib/facilities-list";
import { t } from "@/lib/i18n";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import {
  canCreateFacility,
  canReadFacility,
  canUpdateFacility,
} from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { query, queryPublic } from "@/lib/query";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function FacilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; status?: string; type?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadFacility(user)) {
    return <ForbiddenState locale={locale} />;
  }
  const allowCreate = canCreateFacility(user);
  const allowUpdate = canUpdateFacility(user);
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const status = params.status?.trim() || undefined;
  const type = params.type?.trim() || undefined;
  const [facilities, organizations, regions] = await Promise.all([
    query((token) =>
      listAllFacilities(token, { organizationId, status, type }),
    ),
    query((token) => listOrganizationsForScopePicker(token)),
    queryPublic(() => getRegions()),
  ]);
  if (!facilities.ok) {
    return <PageFailure locale={locale} error={facilities.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const rows = facilities.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.title")}
        description={t(locale, "facilities.platformDescription")}
        meta={
          <span>{t(locale, "grid.recordCount", { count: rows.length })}</span>
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              includeAll
              alsoClear={["status", "type"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          exportFilename="egms-facilities"
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  value: status ?? "",
                  options: facilityStatusFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
                {
                  param: "type",
                  value: type ?? "",
                  options: facilityTypeFacetOptions(),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.type"),
                },
              ]}
            />
          }
          create={
            allowCreate && regions.ok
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
          edit={
            allowUpdate
              ? {
                  title: t(locale, "facilities.editTitle"),
                  description: t(locale, "facilities.editBody"),
                  forms: Object.fromEntries(
                    rows.map((facility) => [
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
                }
              : undefined
          }
          rowIds={rows.map((facility) => facility.id)}
          viewHref="/facilities/{id}"
          columns={[
            t(locale, "common.name"),
            t(locale, "common.organization"),
            t(locale, "common.type"),
            t(locale, "common.status"),
          ]}
          empty={
            status || type ? t(locale, "grid.noResults") : t(locale, "facilities.empty")
          }
          rows={rows.map((facility) => {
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