"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { WorkflowDefinition, WorkflowInstance } from "@/lib/api/types";
import { CreateWorkflowForm } from "@/features/workflows/forms/CreateWorkflowForm";
import type { ListWorkflowsQuery } from "@/features/workflows/schemas";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type WorkflowsListGridModel = {
  rows: WorkflowDefinition[];
  totalItems: number;
  instances: WorkflowInstance[];
  instanceTotalItems: number;
  listQuery: ListWorkflowsQuery;
};

function writeWorkflowsListUrl(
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

export function WorkflowsListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: WorkflowsListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, instances, instanceTotalItems, listQuery } = model;

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeWorkflowsListUrl(pathname, searchParams, next));
    },
    [pathname, router, searchParams],
  );

  return (
    <>
      <DataGrid
        locale={locale}
        features={SERVER_LIST_GRID_FEATURES}
        query={query}
        onQueryChange={onQueryChange}
        totalItems={totalItems}
        exportFilename="egms-workflows"
        mobilePrimaryColumnId="column-1"
        rowIds={rows.map((item) => item.id ?? item.code)}
        create={{
          label: t(locale, "common.add"),
          title: t(locale, "admin.workflowsTitle"),
          description: t(locale, "admin.workflowsBody"),
          form: <CreateWorkflowForm locale={locale} modal />,
        }}
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.entityType"),
          t(locale, "admin.active"),
        ]}
        empty={t(locale, "admin.emptyWorkflows")}
        rows={rows.map((item) => [
          <span key={`${item.code}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.entityType,
          item.isActive ? t(locale, "admin.active") : "—",
        ])}
      />
      <DataGrid
        locale={locale}
        features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
        query={query}
        onQueryChange={onQueryChange}
        totalItems={instanceTotalItems}
        exportFilename="egms-workflow-instances"
        rowIds={instances.map((item) => item.id)}
        columns={[
          t(locale, "common.code"),
          t(locale, "admin.entityType"),
          t(locale, "common.status"),
          t(locale, "common.created"),
        ]}
        empty={t(locale, "admin.emptyInstances")}
        rows={instances.map((item) => [
          item.workflowCode ?? item.id,
          item.entityType ?? "—",
          <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
          formatDate(item.createdAt, locale),
        ])}
      />
    </>
  );
}
