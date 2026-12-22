"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
  Organization,
  Product,
  ReferenceItem,
  UidPolicy,
} from "@/lib/api/types";
import { UidPolicyForm } from "@/features/uid-policies/forms/UidPolicyForm";
import { EditUidPolicyPanel } from "@/features/uid-policies/components/EditUidPolicyPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  uidPolicyStatusFacetOptions,
  type UidPoliciesListUrlQuery,
} from "@/features/uid-policies/list-query";
import type { UidPolicyFormValues } from "@/features/uid-policies/forms/UidPolicyForm";
import { t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { QueryResult } from "@/lib/query";

export type UidPoliciesListGridModel = {
  rows: UidPolicy[];
  totalItems: number;
  allowCreate: boolean;
  allowApprove: boolean;
  listQuery: UidPoliciesListUrlQuery;
  createValues: UidPolicyFormValues;
  markingTypes: QueryResult<ReferenceItem[]>;
  organizations: QueryResult<Organization[]>;
  products: QueryResult<Product[]>;
};

function writeUidPoliciesListUrl(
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

export function UidPoliciesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: UidPoliciesListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    rows,
    totalItems,
    allowCreate,
    allowApprove,
    listQuery,
    createValues,
    markingTypes,
    organizations,
    products,
  } = model;
  const byId = useMemo(
    () => new Map(rows.map((policy) => [policy.id, policy])),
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
        writeUidPoliciesListUrl(pathname, searchParams, next, {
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
      exportFilename="egms-uid-policies"
      toolbar={
        <ServerListToolbar
          locale={locale}
          facets={[
            {
              param: "status",
              value: listQuery.status ?? "",
              options: uidPolicyStatusFacetOptions(locale),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
              alsoClear: ["page"],
            },
          ]}
        />
      }
      create={
        allowCreate
          ? {
              label: t(locale, "uid.newPolicy"),
              title: t(locale, "uid.createTitle"),
              description: t(locale, "uid.createBody"),
              form: (
                <UidPolicyForm
                  locale={locale}
                  values={createValues}
                  markingTypes={markingTypes}
                  organizations={organizations}
                  products={products}
                  modal
                />
              ),
            }
          : undefined
      }
      edit={{
        title: t(locale, "uid.editTitle"),
        description: t(locale, "uid.editBody"),
        renderForm: (id) => {
          const policy = byId.get(id);
          return policy ? (
            <EditUidPolicyPanel
              locale={locale}
              policy={policy}
              canCreate={allowCreate}
              canApprove={allowApprove}
            />
          ) : null;
        },
      }}
      rowIds={rows.map((policy) => policy.id)}
      viewHref="/uid-policies/{id}"
      columns={[
        t(locale, "common.code"),
        t(locale, "common.name"),
        t(locale, "common.status"),
        t(locale, "common.priority"),
      ]}
      empty={
        listQuery.status ? t(locale, "grid.noResults") : t(locale, "uid.empty")
      }
      rows={rows.map((policy) => [
        <span key={policy.id} className="font-mono font-medium">
          {policy.code}
        </span>,
        <BilingualName
          key={`${policy.id}-n`}
          en={policy.nameEn}
          am={policy.nameAm}
          locale={locale}
        />,
        <StatusBadge key={`${policy.id}-s`} status={policy.status} locale={locale} />,
        policy.priority ?? "—",
      ])}
    />
  );
}
