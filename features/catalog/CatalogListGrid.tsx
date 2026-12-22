"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Organization, Product } from "@/lib/api/types";
import { EditProductForm } from "@/features/catalog/forms/EditProductForm";
import type { CatalogListUrlQuery } from "@/features/catalog/schemas";
import {
  PRODUCT_LIST_STATUSES,
  PRODUCT_VARIANT_LIST_STATUSES,
} from "@/features/catalog/schemas";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DataGrid,
  type DataGridQuery,
} from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

import { useEffect, useState } from "react";
import { CreateProductForm } from "@/features/catalog/forms/CreateProductForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { loadCreateProductLookups, type CreateProductLookups } from "@/features/catalog/actions";

export type CatalogListGridModel = {
  rows: Product[];
  totalItems: number;
  allowCreate: boolean;
  allowManage: boolean;
  listQuery: CatalogListUrlQuery;
  organization?: Pick<Organization, "id" | "legalNameEn" | "legalNameAm"> | null;
};

function writeCatalogListUrl(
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

export function CatalogListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: CatalogListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, allowCreate, allowManage, listQuery, organization } =
    model;
  const byId = useMemo(
    () => new Map(rows.map((product) => [product.id, product])),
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
      router.replace(writeCatalogListUrl(pathname, searchParams, next));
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
      exportFilename="egms-products"
      toolbar={
        <ServerListToolbar
          locale={locale}
          search={{
            defaultValue: listQuery.search ?? "",
            placeholder: t(locale, "catalog.search"),
          }}
          facets={[
            {
              param: "status",
              value: listQuery.status ?? "",
              options: PRODUCT_LIST_STATUSES.map((status) => ({
                value: status,
                label: statusLabel(locale, status),
              })),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "common.status"),
            },
            {
              param: "variantStatus",
              value: listQuery.variantStatus ?? "",
              options: PRODUCT_VARIANT_LIST_STATUSES.map((status) => ({
                value: status,
                label: statusLabel(locale, status),
              })),
              placeholder: t(locale, "grid.allValues"),
              ariaLabel: t(locale, "catalog.variants"),
            },
          ]}
        />
      }
      create={
        allowCreate
          ? {
              label: t(locale, "catalog.register"),
              title: t(locale, "catalog.register"),
              description: t(locale, "catalog.scopedDescription"),
              form: <CreateProductFormModal locale={locale} />,
            }
          : undefined
      }
      edit={
        allowManage
          ? {
              title: t(locale, "catalog.editTitle"),
              description: t(locale, "catalog.editBody"),
              renderForm: (id) => {
                const product = byId.get(id);
                return product ? (
                  <EditProductForm locale={locale} product={product} modal />
                ) : null;
              },
            }
          : undefined
      }
      rowIds={rows.map((product) => product.id)}
      viewHref="/catalog/{id}"
      columns={[
        t(locale, "common.product"),
        t(locale, "common.organization"),
        t(locale, "common.brand"),
        t(locale, "common.status"),
      ]}
      empty={
        listQuery.search || listQuery.status
          ? t(locale, "grid.noResults")
          : t(locale, "catalog.empty")
      }
      rows={rows.map((product) => [
        <BilingualName
          key={product.id}
          en={product.nameEn}
          am={product.nameAm}
          locale={locale}
        />,
        <BilingualName
          key={`${product.id}-o`}
          en={organization?.legalNameEn ?? product.organizationId}
          am={organization?.legalNameAm}
          locale={locale}
        />,
        <BilingualName
          key={`${product.id}-b`}
          en={product.brandNameEn}
          am={product.brandNameAm}
          locale={locale}
        />,
        <StatusBadge key={`${product.id}-s`} status={product.status} locale={locale} />,
      ])}
    />
  );
}

export function CreateProductFormModal({ locale }: { locale: Locale }) {
  const [lookups, setLookups] = useState<QueryResult<CreateProductLookups> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    void loadCreateProductLookups().then((result) => {
      if (!cancelled) setLookups(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!lookups) {
    return (
      <p className="text-sm text-muted" role="status">
        {t(locale, "common.loading")}
      </p>
    );
  }

  if (!lookups.ok) {
    return <SectionFailure locale={locale} error={lookups.error} />;
  }

  return (
    <CreateProductForm
      locale={locale}
      organizations={lookups.data.organizations}
      categories={lookups.data.categories}
      units={lookups.data.units}
      modal
    />
  );
}
