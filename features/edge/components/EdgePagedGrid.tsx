"use client";

import { useCallback, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DataGrid,
  type DataGridCreate,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import type { Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

function writeListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
) {
  const params = new URLSearchParams(current.toString());

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));
  params.delete("q");
  params.delete("sortBy");
  params.delete("sortOrder");

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function EdgePagedGrid({
  locale,
  page,
  pageSize,
  totalItems,
  exportFilename,
  viewHref,
  mobilePrimaryColumnId,
  columns,
  empty,
  rows,
  rowIds,
  create,
}: {
  locale: Locale;
  page: number;
  pageSize: number;
  totalItems: number;
  exportFilename: string;
  viewHref?: string;
  mobilePrimaryColumnId?: string;
  columns: Array<string | { id: string; label: string; filterable?: boolean }>;
  empty: string;
  rows: ReactNode[][];
  rowIds: string[];
  create?: DataGridCreate;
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
      router.replace(writeListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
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
      create={create}
      rowIds={rowIds}
      columns={columns}
      empty={empty}
      rows={rows}
    />
  );
}
