"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Facility, Organization } from "@/lib/api/types";
import { EditFacilityForm } from "@/features/facilities/forms/EditFacilityForm";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { titleCase } from "@/lib/format";
import {
  facilityStatusFacetOptions,
  facilityTypeFacetOptions,
  type FacilitiesListUrlQuery,
} from "@/features/facilities/facilities-list";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { QueryResult } from "@/lib/query";

import { useEffect, useState } from "react";
import { CreateFacilityForm } from "@/features/facilities/forms/CreateFacilityForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { loadCreateFacilityLookups, type CreateFacilityLookups } from "@/features/facilities/actions";

export type FacilitiesListGridModel = {
  rows: Facility[];
  organizations: QueryResult<Organization[]>;
  totalItems: number;
  allowCreate: boolean;
  allowManage: boolean;
  listQuery: FacilitiesListUrlQuery;
};

function writeFacilitiesListUrl(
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

export function FacilitiesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: FacilitiesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, organizations, totalItems, allowCreate, allowManage, listQuery } =
    model;
  const orgById = useMemo(
    () =>
      new Map(
        (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
      ),
    [organizations],
  );
  const byId = useMemo(
    () => new Map(rows.map((facility) => [facility.id, facility])),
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
      router.replace(writeFacilitiesListUrl(pathname, searchParams, next));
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
      exportFilename="egms-facilities"
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              value: listQuery.status ?? "",
              options: facilityStatusFacetOptions(locale),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
              alsoClear: ["page"],
            },
            {
              param: "type",
              value: listQuery.type ?? "",
              options: facilityTypeFacetOptions(),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.type"),
              alsoClear: ["page"],
            },
          ]}
        />
      }
      create={
        allowCreate
          ? {
              label: t(locale, "facilities.add"),
              title: t(locale, "facilities.add"),
              description: t(locale, "facilities.platformDescription"),
              form: <CreateFacilityFormModal locale={locale} />,
            }
          : undefined
      }
      edit={
        allowManage
          ? {
              title: t(locale, "facilities.editTitle"),
              description: t(locale, "facilities.editBody"),
              renderForm: (id) => {
                const facility = byId.get(id);
                return facility ? (
                  <EditFacilityForm
                    locale={locale}
                    organizations={organizations}
                    facility={facility}
                    modal
                  />
                ) : null;
              },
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
        listQuery.status || listQuery.type
          ? t(locale, "grid.noResults")
          : t(locale, "facilities.empty")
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
          <StatusBadge
            key={`${facility.id}-s`}
            status={facility.status}
            locale={locale}
          />,
        ];
      })}
    />
  );
}

export function CreateFacilityFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateFacilityLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateFacilityLookups().then((result) => {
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
    <CreateFacilityForm
      locale={locale}
      organizations={lookups.data.organizations}
      regions={lookups.data.regions}
      modal
    />
  );
}
