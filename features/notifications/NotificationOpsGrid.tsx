"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Notification } from "@/lib/api/types";
import {
  notificationChannelFacetOptions,
  notificationStatusFacetOptions,
} from "@/features/notifications/schemas";
import type { ListAdminNotificationsQuery } from "@/features/notifications/schemas"; // pragma: allowlist secret
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type NotificationOpsGridModel = {
  rows: Notification[];
  totalItems: number;
  listQuery: ListAdminNotificationsQuery; // pragma: allowlist secret
};

function writeNotificationOpsListUrl(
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

export function NotificationOpsGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: NotificationOpsGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, listQuery } = model;
  const hasFilters = Boolean(listQuery.status || listQuery.channel);

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeNotificationOpsListUrl(pathname, searchParams, next));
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
      exportFilename="egms-notification-ops"
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              param: "status",
              value: listQuery.status ?? "",
              options: notificationStatusFacetOptions(locale),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
            },
            {
              param: "channel",
              value: listQuery.channel ?? "",
              options: notificationChannelFacetOptions(),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "platform.channel"),
            },
          ]}
        />
      }
      rowIds={rows.map((row) => row.id)}
      columns={[
        t(locale, "common.name"),
        t(locale, "platform.channel"),
        t(locale, "common.status"),
        t(locale, "platform.template"),
        t(locale, "common.created"),
      ]}
      empty={
        hasFilters ? t(locale, "grid.noResults") : t(locale, "notifications.empty")
      }
      rows={rows.map((row) => [
        row.subject || row.body || row.id.slice(0, 8),
        row.channel ?? "—",
        <StatusBadge key={`${row.id}-s`} status={row.status} locale={locale} />,
        row.templateCode ?? row.category ?? "—",
        formatDateTime(row.createdAt, locale),
      ])}
    />
  );
}
