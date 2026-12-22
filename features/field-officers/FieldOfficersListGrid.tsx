"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
import { CreateFieldOfficerForm } from "@/features/field-officers/forms/CreateFieldOfficerForm";
import { EditFieldOfficerStatusForm } from "@/features/field-officers/forms/EditFieldOfficerStatusForm";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  FIELD_OFFICER_LIST_STATUSES,
  type FieldOfficersListUrlQuery,
} from "@/features/field-officers/field-officers-list-query";

export type FieldOfficersListGridModel = {
  rows: AuthUser[];
  totalItems: number;
  allowCreate: boolean;
  allowManage: boolean;
  listQuery: FieldOfficersListUrlQuery;
};

function writeFieldOfficersListUrl(
  pathname: string,
  current: URLSearchParams,
  next: DataGridQuery,
  facets: { status?: string },
) {
  const params = new URLSearchParams(current.toString());

  if (next.page > 1) params.set("page", String(next.page));
  else params.delete("page");

  params.set("pageSize", String(next.pageSize));

  if (facets.status) params.set("status", facets.status);
  else params.delete("status");

  params.delete("q");
  params.delete("sortBy");
  params.delete("sortOrder");

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function FieldOfficersListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: FieldOfficersListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, allowCreate, allowManage, listQuery } = model;
  const byId = useMemo(
    () => new Map(rows.map((officer) => [officer.id, officer])),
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
      router.replace(
        writeFieldOfficersListUrl(pathname, searchParams, next, {
          status: listQuery.status,
        }),
      );
    },
    [listQuery.status, pathname, router, searchParams],
  );

  return (
    <DataGrid
      locale={locale}
      features={SERVER_LIST_GRID_FEATURES}
      query={query}
      onQueryChange={onQueryChange}
      totalItems={totalItems}
      exportFilename="egms-field-officers"
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              param: "status",
              value: listQuery.status ?? "",
              options: FIELD_OFFICER_LIST_STATUSES.map((status) => ({
                value: status,
                label: statusLabel(locale, status),
              })),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
            },
          ]}
        />
      }
      create={
        allowCreate
          ? {
              label: t(locale, "fieldOfficers.create"),
              title: t(locale, "fieldOfficers.create"),
              description: t(locale, "fieldOfficers.createHint"),
              form: <CreateFieldOfficerForm locale={locale} modal />,
            }
          : undefined
      }
      edit={
        allowManage
          ? {
              title: t(locale, "fieldOfficers.editTitle"),
              description: t(locale, "fieldOfficers.editBody"),
              renderForm: (id) => {
                const officer = byId.get(id);
                return officer ? (
                  <EditFieldOfficerStatusForm
                    locale={locale}
                    officer={officer}
                    modal
                  />
                ) : null;
              },
            }
          : undefined
      }
      rowIds={rows.map((officer) => officer.id)}
      columns={[
        { id: "officer", label: t(locale, "fieldOfficers.columnOfficer") },
        { id: "username", label: t(locale, "common.username") },
        { id: "status", label: t(locale, "common.status") },
      ]}
      empty={
        listQuery.status
          ? t(locale, "grid.noResults")
          : t(locale, "fieldOfficers.empty")
      }
      rows={rows.map((officer) => [
        <span key={officer.id} className="font-medium">
          {displayName(officer)}
          <span className="block text-xs font-normal text-muted">
            {officer.email}
          </span>
        </span>,
        officer.username,
        <StatusBadge
          key={`${officer.id}-s`}
          status={officer.status}
          locale={locale}
        />,
      ])}
    />
  );
}
