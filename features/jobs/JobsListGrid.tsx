"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { JobSchedule } from "@/lib/api/types";
import { cleanupUploadsAction } from "@/lib/actions/operations";
import { UpsertJobScheduleForm } from "@/features/jobs/forms/UpsertJobScheduleForm";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { ListJobsQuery } from "@/features/jobs/schemas";

export type JobsListGridModel = {
  rows: JobSchedule[];
  totalItems: number;
  listQuery: ListJobsQuery;
};

function writeJobsListUrl(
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

export function JobsListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: JobsListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery } = model;

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeJobsListUrl(pathname, searchParams, next));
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
      toolbar={
        <MutationForm action={cleanupUploadsAction} locale={locale}>
          <SubmitButton locale={locale} variant="secondary" size="sm">
            {t(locale, "ops.cleanupUploads")}
          </SubmitButton>
        </MutationForm>
      }
      rowIds={rows.map((item) => item.id ?? item.jobCode)}
      create={{
        label: t(locale, "common.add"),
        title: t(locale, "admin.jobsTitle"),
        description: t(locale, "admin.jobsBody"),
        form: <UpsertJobScheduleForm locale={locale} modal />,
      }}
      columns={[
        t(locale, "admin.jobCode"),
        t(locale, "admin.cron"),
        t(locale, "admin.timezone"),
        t(locale, "admin.enabled"),
      ]}
      empty={t(locale, "admin.emptyJobs")}
      rows={rows.map((item) => [
        <span key={`${item.jobCode}-c`} className="font-mono">
          {item.jobCode}
        </span>,
        <span key={`${item.jobCode}-r`} className="font-mono text-xs">
          {item.cron}
        </span>,
        item.timezone ?? "Africa/Addis_Ababa",
        item.enabled ? t(locale, "admin.enabled") : "—",
      ])}
    />
  );
}
