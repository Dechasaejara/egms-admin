"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
  AdminReferenceRow,
  NotificationTemplate,
  ReferenceItem,
} from "@/lib/api/types";
import { CreateTemplateForm } from "@/features/templates/forms/CreateTemplateForm";
import type { ListTemplatesQuery } from "@/features/templates/schemas";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type TemplatesListGridModel = {
  rows: NotificationTemplate[];
  totalItems: number;
  listQuery: ListTemplatesQuery;
  languages: QueryResult<(AdminReferenceRow | ReferenceItem)[]>;
};

function writeTemplatesListUrl(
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

export function TemplatesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: TemplatesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery, languages } = model;

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeTemplatesListUrl(pathname, searchParams, next));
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
      exportFilename="egms-templates"
      mobilePrimaryColumnId="column-1"
      create={{
        label: t(locale, "admin.newTemplate"),
        title: t(locale, "admin.newTemplate"),
        description: t(locale, "admin.templatesBody"),
        form: <CreateTemplateForm locale={locale} languages={languages} />,
      }}
      rowIds={rows.map((item) => item.id ?? `${item.code}-${item.languageId}`)}
      columns={[
        t(locale, "common.code"),
        t(locale, "common.name"),
        t(locale, "admin.channel"),
        t(locale, "admin.languageId"),
        t(locale, "common.status"),
      ]}
      empty={t(locale, "admin.emptyTemplates")}
      rows={rows.map((item) => [
        <span key={`${item.code}-c`} className="font-mono">
          {item.code}
        </span>,
        item.name,
        item.channel,
        item.languageId,
        <StatusBadge key={`${item.code}-s`} status={item.status} locale={locale} />,
      ])}
    />
  );
}
