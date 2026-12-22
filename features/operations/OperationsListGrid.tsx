"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Facility, ProductionLineBoardRow } from "@/lib/api/types";
import { CreateBoardProductionLineForm } from "@/features/operations/forms/CreateBoardProductionLineForm";
import { MaintenanceNote } from "@/features/operations/components/MaintenanceNote";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid, type DataGridQuery } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { heartbeatIsFresh } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveMaintenanceTag } from "@/lib/maintenance-tag";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { ListOperationsQuery } from "@/features/operations/schemas";

export type OperationsListGridModel = {
  rows: ProductionLineBoardRow[];
  totalItems: number;
  allowCreate: boolean;
  facilities: Facility[];
  listQuery: ListOperationsQuery;
};

function writeOperationsListUrl(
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

export function OperationsListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: OperationsListGridModel;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rows, totalItems, allowCreate, facilities, listQuery } = model;

  const query: DataGridQuery = {
    search: "",
    sort: null,
    filters: {},
    page: listQuery.page,
    pageSize: listQuery.pageSize,
  };

  const onQueryChange = useCallback(
    (next: DataGridQuery) => {
      router.replace(writeOperationsListUrl(pathname, searchParams, next));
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
      exportFilename="egms-line-operations"
      viewHref="/operations/{id}"
      create={
        allowCreate && facilities.length
          ? {
              label: t(locale, "productionLines.add"),
              title: t(locale, "productionLines.add"),
              description: t(locale, "productionLines.gridHint"),
              form: (
                <CreateBoardProductionLineForm
                  locale={locale}
                  facilities={facilities}
                  modal
                />
              ),
            }
          : undefined
      }
      rowIds={rows.map(
        (item, index) => item.productionLineId ?? item.id ?? `row-${index}`,
      )}
      columns={[
        t(locale, "common.name"),
        t(locale, "common.facility"),
        t(locale, "ops.operationalStatus"),
        t(locale, "ops.heartbeatState"),
        t(locale, "ops.maintenanceTag"),
        t(locale, "ops.remainingPrintable"),
        t(locale, "ops.lastSeen"),
      ]}
      empty={t(locale, "ops.emptyOperations")}
      rows={rows.map((item) => {
        const lineId = item.productionLineId ?? item.id;
        return [
          lineId ? (
            <Link key={`${lineId}-n`} href={`/operations/${lineId}`} className="ui-link">
              <BilingualName
                en={item.nameEn ?? lineId.slice(0, 8)}
                am={item.nameAm}
                locale={locale}
              />
            </Link>
          ) : (
            "—"
          ),
          item.facility?.nameEn ? (
            <BilingualName
              key={`${lineId}-f`}
              en={item.facility.nameEn}
              am={item.facility.nameAm}
              locale={locale}
            />
          ) : (
            "—"
          ),
          <StatusBadge
            key={`${lineId}-s`}
            status={item.operationalStatus}
            locale={locale}
          />,
          heartbeatIsFresh(item.lastHeartbeatAt)
            ? t(locale, "ops.heartbeatFresh")
            : t(locale, "ops.heartbeatStale"),
          <MaintenanceNote
            key={`${lineId}-c`}
            locale={locale}
            tag={resolveMaintenanceTag(item)}
          />,
          String(item.remainingPrintable ?? "—"),
          formatDate(item.lastHeartbeatAt, locale),
        ];
      })}
    />
  );
}
