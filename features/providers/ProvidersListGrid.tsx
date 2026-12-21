"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ExternalSystem } from "@/lib/api/types";
import { CreateProviderForm } from "@/features/providers/forms/CreateProviderForm";
import { ProviderCredentialForm } from "@/features/providers/forms/ProviderCredentialForm";
import type { ListProvidersQuery } from "@/features/providers/schemas";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type ProvidersListGridModel = {
  rows: ExternalSystem[];
  totalItems: number;
  listQuery: ListProvidersQuery;
};

function writeProvidersListUrl(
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

export function ProvidersListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: ProvidersListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery } = model;
  const byId = useMemo(
    () => new Map(rows.map((system) => [system.id, system])),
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
      router.replace(writeProvidersListUrl(pathname, searchParams, next));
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
      exportFilename="egms-providers"
      mobilePrimaryColumnId="column-1"
      create={{
        label: t(locale, "admin.newProvider"),
        title: t(locale, "admin.newProvider"),
        description: t(locale, "admin.providersBody"),
        form: <CreateProviderForm locale={locale} />,
      }}
      edit={{
        title: t(locale, "admin.credentials"),
        description: t(locale, "admin.credentialMeta"),
        renderForm: (id) => {
          const system = byId.get(id);
          return system ? (
            <ProviderCredentialForm locale={locale} system={system} />
          ) : null;
        },
      }}
      rowIds={rows.map((item) => item.id)}
      columns={[
        t(locale, "common.code"),
        t(locale, "common.name"),
        t(locale, "common.type"),
        t(locale, "admin.baseUrl"),
        t(locale, "admin.enabled"),
      ]}
      empty={t(locale, "admin.emptyProviders")}
      rows={rows.map((item) => [
        <span key={`${item.id}-c`} className="font-mono">
          {item.code}
        </span>,
        item.name,
        item.type,
        item.baseUrl ?? "—",
        <StatusBadge
          key={`${item.id}-s`}
          status={item.enabled ? "ACTIVE" : "RETIRED"}
          locale={locale}
        />,
      ])}
    />
  );
}
