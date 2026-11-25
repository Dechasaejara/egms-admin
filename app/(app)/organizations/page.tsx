import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { getRegions } from "@/lib/api/reference";
import { listOrganizationsPage, getOrganizationTypes } from "@/lib/api/organizations";
import { CreateOrganizationForm } from "@/components/forms/CreateOrganizationForm";
import { EditOrganizationForm } from "@/components/forms/EditOrganizationForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import { isPlatformAdmin } from "@/lib/auth/permissions";
import {
  organizationStatusFacetOptions,
  parseOrganizationListStatus,
} from "@/lib/organizations-list";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { query, queryPublic } from "@/lib/query";

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  const canRegisterOrganization = isPlatformAdmin(user);
  const search = params.q?.trim() || undefined;
  const status = parseOrganizationListStatus(params.status);
  const pagination = parseListPagination(params);
  const [organizations, regions, organizationTypes] = await Promise.all([
    query((token) =>
      listOrganizationsPage(token, {
        search,
        status,
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    queryPublic(() => getRegions()),
    queryPublic(() => getOrganizationTypes()),
  ]);
  if (!organizations.ok) {
    return <PageFailure locale={locale} error={organizations.error} />;
  }

  const rows = organizations.data.data;
  const serverPagination = toServerPagination(
    organizations.data.pageInfo,
    pagination.pageSize,
  );

  return (
    <>
      <PageHeader
        title={t(locale, "orgs.title")}
        description={t(locale, "orgs.description")}
        locale={locale}
        meta={
          <span>{t(locale, "grid.recordCount", { count: serverPagination.totalItems })}</span>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          toolbar={
            <ServerListToolbar
              locale={locale}
              search={{
                defaultValue: search ?? "",
                placeholder: t(locale, "orgs.search"),
              }}
              facets={[
                {
                  value: status ?? "",
                  options: organizationStatusFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          exportFilename="egms-organizations"
          create={
            canRegisterOrganization && regions.ok
              ? {
                  label: t(locale, "orgs.register"),
                  title: t(locale, "orgs.onboardTitle"),
                  description: t(locale, "orgs.onboardBody"),
                  form: (
                    <CreateOrganizationForm
                      locale={locale}
                      regions={regions.data}
                      organizationTypes={
                        organizationTypes.ok ? organizationTypes.data : undefined
                      }
                      modal
                    />
                  ),
                }
              : undefined
          }
          edit={{
            title: t(locale, "orgs.editTitle"),
            description: t(locale, "orgs.editBody"),
            forms: Object.fromEntries(
              rows.map((organization) => [
                organization.id,
                <EditOrganizationForm
                  key={organization.id}
                  locale={locale}
                  organization={organization}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={rows.map((org) => org.id)}
          viewHref="/organizations/{id}"
          columns={[
            t(locale, "orgs.title"),
            t(locale, "uid.orgCode"),
            t(locale, "common.tin"),
            t(locale, "common.type"),
            t(locale, "common.status"),
          ]}
          empty={
            search || status
              ? t(locale, "grid.noResults")
              : t(locale, "orgs.empty")
          }
          rows={rows.map((org) => [
            <BilingualName key={org.id} en={org.legalNameEn} am={org.legalNameAm} locale={locale} />,
            org.organizationCode ?? "—",
            org.tin,
            titleCase(org.organizationType),
            <StatusBadge key={`${org.id}-s`} status={org.status} locale={locale} />,
          ])}
        />
      </PageListShell>
    </>
  );
}
