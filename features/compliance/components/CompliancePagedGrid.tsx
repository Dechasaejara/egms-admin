"use client";

import { useCallback, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import {
  ServerListToolbar,
  type ServerListToolbarFacet,
} from "@/components/ui/ServerListToolbar";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

function writeListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
  facetParam: string,
  facetValue?: string,
) {
  const params = new URLSearchParams(current.toString());

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));

  if (facetValue) params.set(facetParam, facetValue);
  else params.delete(facetParam);

  params.delete("q");
  params.delete("sortBy");
  params.delete("sortOrder");

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function CompliancePagedGrid({
  locale,
  page,
  pageSize,
  totalItems,
  facetParam,
  facetValue,
  facetOptions,
  facetAriaLabel,
  extraFacets = [],
  showFacet = true,
  facetLabels = "status",
  extraFacets = [],
  exportFilename,
  viewHref,
  mobilePrimaryColumnId,
  columns,
  empty,
  rows,
  rowIds,
}: {
  locale: Locale;
  page: number;
  pageSize: number;
  totalItems: number;
  facetParam: string;
  facetValue?: string;
  facetOptions: readonly string[];
  facetAriaLabel: string;
  extraFacets?: Array<{
    param: string;
    value?: string;
    options: readonly string[];
    ariaLabel: string;
  }>;
  showFacet?: boolean;
  facetLabels?: "status" | "raw";
  extraFacets?: ServerListToolbarFacet[];
  exportFilename: string;
  viewHref: string;
  mobilePrimaryColumnId?: string;
  columns: Array<string | { id: string; label: string; filterable?: boolean }>;
  empty: string;
  rows: ReactNode[][];
  rowIds: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page,
    pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(
        writeListUrl(pathname, searchParams, next, facetParam, facetValue),
      );
    },
    [facetParam, facetValue, pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename={exportFilename}
      viewHref={viewHref}
      mobilePrimaryColumnId={mobilePrimaryColumnId}
      toolbar={
        showFacet ? (
          <ServerListToolbar
            locale={locale}
            facets={[
              {
                param: facetParam,
                value: facetValue ?? "",
                options: facetOptions.map((value) => ({
                  value,
                  label:
                    facetLabels === "raw" ? value : statusLabel(locale, value),
                })),
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: facetAriaLabel,
              },
              ...extraFacets.map((facet) => ({
                param: facet.param,
                value: facet.value ?? "",
                options: facet.options.map((value) => ({
                  value,
                  label:
                    facetLabels === "raw" ? value : statusLabel(locale, value),
                })),
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: facet.ariaLabel,
              })),
            ]}
          />
        ) : undefined
      }
      rowIds={rowIds}
      columns={columns}
      empty={empty}
      rows={rows}
    />
  );
}
