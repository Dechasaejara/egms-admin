"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Organization } from "@/lib/api/types";
import { EditOrganizationForm } from "@/features/organizations/forms/EditOrganizationForm";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  organizationListColumns,
  organizationStatusFacetOptions,
  organizationTypeFacetOptions,
  type OrganizationsListUrlQuery,
} from "@/features/organizations/organizations-list";

import { useEffect, useState } from "react";
import { CreateOrganizationForm } from "@/features/organizations/forms/CreateOrganizationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { loadCreateOrganizationLookups, type CreateOrganizationLookups } from "@/features/organizations/actions";

export type OrganizationsListGridModel = {
  rows: Organization[];
  totalItems: number;
  allowCreate: boolean;
  allowManage: boolean;
  listQuery: OrganizationsListUrlQuery;
};

function writeOrganizationsListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
) {
  const params = new URLSearchParams(current.toString());

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function OrganizationsListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: OrganizationsListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, allowCreate, allowManage, listQuery } = model;
  const byId = useMemo(
    () => new Map(rows.map((organization) => [organization.id, organization])),
    [rows],
  );

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeOrganizationsListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={SERVER_LIST_GRID_FEATURES}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename="egms-organizations"
      toolbar={
        <ServerListToolbar
          locale={locale}
          search={{
            defaultValue: listQuery.search ?? "",
            placeholder: t(locale, "orgs.search"),
          }}
          facets={[
            {
              value: listQuery.status ?? "",
              options: organizationStatusFacetOptions(locale),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
            },
            {
              param: "organizationType",
              value: listQuery.organizationType ?? "",
              options: organizationTypeFacetOptions(locale),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.organizationType"),
            },
          ]}
        />
      }
      create={
        allowCreate
          ? {
              label: t(locale, "orgs.register"),
              title: t(locale, "orgs.onboardTitle"),
              description: t(locale, "orgs.onboardBody"),
              form: <CreateOrganizationFormModal locale={locale} />,
            }
          : undefined
      }
      edit={
        allowManage
          ? {
              title: t(locale, "orgs.editTitle"),
              description: t(locale, "orgs.editBody"),
              renderForm: (id) => {
                const organization = byId.get(id);
                return organization ? (
                  <EditOrganizationForm
                    locale={locale}
                    organization={organization}
                    modal
                  />
                ) : null;
              },
            }
          : undefined
      }
      rowIds={rows.map((organization) => organization.id)}
      viewHref="/organizations/{id}"
      columns={organizationListColumns(locale)}
      empty={
        listQuery.search || listQuery.status || listQuery.organizationType
          ? t(locale, "grid.noResults")
          : t(locale, "orgs.empty")
      }
      rows={rows.map((organization) => [
        <BilingualName
          key={organization.id}
          en={organization.legalNameEn}
          am={organization.legalNameAm}
          locale={locale}
        />,
        organization.organizationCode ?? "—",
        organization.tin,
        titleCase(organization.organizationType),
        <StatusBadge
          key={`${organization.id}-s`}
          status={organization.status}
          locale={locale}
        />,
        <StatusBadge
          key={`${organization.id}-kyc`}
          status={organization.kycStatus}
          locale={locale}
        />,
      ])}
    />
  );
}

export function CreateOrganizationFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateOrganizationLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateOrganizationLookups().then((result) => {
      if (!cancelled) setLookups(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!lookups) {
    return (
      <p className="text-sm text-muted" role="status">
        {t(locale, "common.loading")}
      </p>
    );
  }

  if (!lookups.ok) {
    return <SectionFailure locale={locale} error={lookups.error} />;
  }

  return (
    <CreateOrganizationForm
      locale={locale}
      regions={lookups.data.regions}
      organizationTypes={lookups.data.organizationTypes}
      modal
    />
  );
}
