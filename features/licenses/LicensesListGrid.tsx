"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { IssuedLicense, LicenseApplication, Organization } from "@/lib/api/types";
import {
  issuedLicenseStatusFacetOptions,
  licenseApplicationStatusFacetOptions,
  type LicensesListUrlQuery,
} from "@/features/licenses/schemas";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";
import { linkedRecordCount } from "@/features/licenses/licenses-grid";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { QueryResult } from "@/lib/query";

import { useEffect, useState } from "react";
import { CreateLicenseApplicationForm } from "@/features/licenses/forms/CreateLicenseApplicationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { loadCreateLicenseApplicationLookups, type CreateLicenseApplicationLookups } from "@/features/licenses/actions";

export type LicensesListGridModel = {
  view: LicensesListUrlQuery["view"];
  applications: LicenseApplication[];
  licenses: IssuedLicense[];
  organizations: QueryResult<Organization[]>;
  totalItems: number;
  allowCreate: boolean;
  listQuery: LicensesListUrlQuery;
};

function writeLicensesListUrl(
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

export function LicensesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: LicensesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { view, applications, licenses, organizations, totalItems, allowCreate, listQuery } =
    model;
  const orgById = useMemo(
    () =>
      new Map(
        (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
      ),
    [organizations],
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
      router.replace(writeLicensesListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
  );

  const statusFacets =
    view === "issued"
      ? issuedLicenseStatusFacetOptions(locale)
      : licenseApplicationStatusFacetOptions(locale);

  const toolbar = (
    <ServerListToolbar
      locale={locale}
      facets={[
        {
          param: "status",
          value: listQuery.status ?? "",
          options: statusFacets,
          placeholder: t(locale, "grid.allValues"),
          ariaLabel: t(locale, "common.status"),
          alsoClear: ["page"],
        },
      ]}
    />
  );

  if (view === "applications") {
    return (
      <DataGrid
        locale={locale}
        features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
        query={query}
        onQueryChange={onQueryChange}
        totalItems={totalItems}
        exportFilename="egms-license-applications"
        toolbar={toolbar}
        create={
          allowCreate
            ? {
                label: t(locale, "licenses.newApplication"),
                title: t(locale, "licenses.newApplication"),
                description: t(locale, "licenses.createApplicationBody"),
                form: <CreateLicenseApplicationFormModal locale={locale} />,
              }
            : undefined
        }
        rowIds={applications.map((item) => item.id)}
        viewHref="/licenses/applications/{id}"
        columns={[
          t(locale, "common.application"),
          t(locale, "common.organization"),
          t(locale, "licenses.licenseType"),
          t(locale, "licenses.linkedFacilities"),
          t(locale, "licenses.linkedProducts"),
          t(locale, "common.created"),
          t(locale, "common.updated"),
          t(locale, "common.status"),
        ]}
        empty={
          listQuery.status ? t(locale, "grid.noResults") : t(locale, "licenses.emptyApps")
        }
        rows={applications.map((item) => {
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
      />
    );
  }

  return (
    <DataGrid
      locale={locale}
      features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename="egms-licenses"
      toolbar={toolbar}
      rowIds={licenses.map((item) => item.id)}
      viewHref="/licenses/{id}"
      columns={[
        t(locale, "licenses.licenseNumber"),
        t(locale, "common.organization"),
        t(locale, "licenses.licenseType"),
        t(locale, "licenses.applicationId"),
        t(locale, "common.issued"),
        t(locale, "common.expires"),
        t(locale, "common.status"),
      ]}
      empty={
        listQuery.status ? t(locale, "grid.noResults") : t(locale, "licenses.emptyIssued")
      }
      rows={licenses.map((item) => {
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
    />
  );
}

export function CreateLicenseApplicationFormModal({
  locale,
}: {
  locale: Locale;
}) {
  const [lookups, setLookups] = useState<QueryResult<CreateLicenseApplicationLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateLicenseApplicationLookups().then((result) => {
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
    <CreateLicenseApplicationForm
      locale={locale}
      organizations={lookups.data.organizations}
      licenseTypes={lookups.data.licenseTypes}
      facilities={lookups.data.facilities}
      products={lookups.data.products}
      modal
    />
  );
}
