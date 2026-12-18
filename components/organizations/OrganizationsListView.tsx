import { PageListShell, type DataGridColumn } from "@dechasaejara/react";
import { CreateOrganizationForm } from "@/components/forms/CreateOrganizationForm";
import { EditOrganizationForm } from "@/components/forms/EditOrganizationForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { GeoNode, Organization, OrganizationType } from "@/lib/api/types";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { organizationStatusFacetOptions } from "@/lib/organizations-list";
import type { QueryResult } from "@/lib/query";

export function OrganizationsListView({
  locale,
  rows,
  serverPagination,
  search,
  status,
  canRegisterOrganization,
  regions,
  organizationTypes,
}: {
  locale: Locale;
  rows: Organization[];
  serverPagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  search?: string;
  status?: string;
  canRegisterOrganization: boolean;
  regions: QueryResult<GeoNode[]>;
  organizationTypes: QueryResult<OrganizationType[]>;
}) {
  const columns: DataGridColumn[] = [
    { id: "name", label: t(locale, "orgs.title"), sortable: true },
    { id: "code", label: t(locale, "uid.orgCode"), sortable: true },
    { id: "tin", label: t(locale, "common.tin"), sortable: true },
    { id: "type", label: t(locale, "common.type"), sortable: true },
    { id: "status", label: t(locale, "common.status"), sortable: true },
  ];

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "orgs.title")}
        description={t(locale, "orgs.description")}
        icon="organizations"
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={SERVER_LIST_GRID_FEATURES}
          serverPagination={serverPagination}
          totalItems={serverPagination.totalItems}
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
          columns={columns}
          empty={
            search || status
              ? t(locale, "grid.noResults")
              : t(locale, "orgs.empty")
          }
          rows={rows.map((org) => [
            <BilingualName
              key={org.id}
              en={org.legalNameEn}
              am={org.legalNameAm}
              locale={locale}
            />,
            org.organizationCode ?? "—",
            org.tin,
            titleCase(org.organizationType),
            <StatusBadge key={`${org.id}-s`} status={org.status} locale={locale} />,
          ])}
          sortValues={rows.map((org) => ({
            name: org.legalNameEn,
            code: org.organizationCode,
            tin: org.tin,
            type: org.organizationType,
            status: org.status,
          }))}
        />
      </PageListShell>
    </>
  );
}
