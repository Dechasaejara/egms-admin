"use client";

import { useCallback, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DataGrid,
  type DataGridCreate,
  type DataGridEdit,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import type { Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

function writePagedListUrl(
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

export function ReferencePagedGrid({
  locale,
  exportFilename,
  columns,
  rows,
  rowIds,
  empty,
  viewHref,
  create,
  edit,
  page,
  pageSize,
  totalItems,
}: {
  locale: Locale;
  exportFilename: string;
  columns: string[];
  rows: ReactNode[][];
  rowIds: string[];
  empty: string;
  viewHref?: string;
  create?: DataGridCreate;
  edit?: DataGridEdit;
  page: number;
  pageSize: number;
  totalItems: number;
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
      router.replace(writePagedListUrl(pathname, searchParams, next));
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
      exportFilename={exportFilename}
      create={create}
      edit={edit}
      rowIds={rowIds}
      viewHref={viewHref}
      columns={columns}
      empty={empty}
      rows={rows}
    />
  );
}
