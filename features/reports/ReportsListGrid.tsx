"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReportDefinition, ReportJob } from "@/lib/api/types";
import type { ReportsListUrlQuery } from "@/features/reports/list-query";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type ReportsListGridModel = {
  definitions: ReportDefinition[];
  jobs: ReportJob[];
  jobsTotalItems: number;
  canRun: boolean;
  listQuery: ReportsListUrlQuery;
};

function definitionName(definition: ReportDefinition) {
  return {
    en: definition.nameEn || definition.name || definition.code,
    am: definition.nameAm,
  };
}

function writeReportsListUrl(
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

export function ReportsListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: ReportsListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { definitions, jobs, jobsTotalItems, canRun, listQuery } = model;

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeReportsListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
  );

  return (
    <>
      <DataGrid
        locale={locale}
        features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
        rowIds={definitions.map((item) => item.code)}
        mobilePrimaryColumnId="column-1"
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "reports.requiredRole"),
          t(locale, "grid.actions"),
        ]}
        empty={t(locale, "reports.emptyDefinitions")}
        rows={definitions.map((definition) => {
          const name = definitionName(definition);
          return [
            <span key={`${definition.code}-c`} className="font-mono">
              {definition.code}
            </span>,
            <BilingualName
              key={`${definition.code}-n`}
              en={name.en}
              am={name.am}
              locale={locale}
            />,
            definition.requiredRole ?? "—",
            canRun ? (
              <Link
                key={`${definition.code}-run`}
                href={`/reports?run=${encodeURIComponent(definition.code)}`}
                className="text-sm ui-link"
              >
                {t(locale, "reports.run")}
              </Link>
            ) : (
              "—"
            ),
          ];
        })}
      />

      <section className="space-y-4">
        <h2 className="font-semibold">{t(locale, "reports.recentJobs")}</h2>
        <DataGrid
          locale={locale}
          features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
          query={query}
          onQueryChange={onQueryChange}
          totalItems={jobsTotalItems}
          viewHref="/reports/jobs/{id}"
          rowIds={jobs.map((item) => item.id)}
          columns={[
            t(locale, "common.code"),
            t(locale, "common.status"),
            t(locale, "common.created"),
          ]}
          empty={t(locale, "reports.emptyJobs")}
          rows={jobs.map((item) => [
            <span key={`${item.id}-c`} className="font-mono">
              {item.reportCode ?? item.jobCode ?? item.id.slice(0, 8)}
            </span>,
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            formatDate(item.createdAt, locale),
          ])}
        />
      </section>
    </>
  );
}
