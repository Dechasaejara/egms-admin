import Link from "next/link";
import { GeneratedStampsGrid } from "@/components/stamps/GeneratedStampsGrid";
import { inventoryListHref } from "@/components/inventory/InventoryListTabNav";
import { ButtonLink } from "@/components/ui/Button";
import { SectionFailure } from "@/components/ui/QueryState";
import type { StampOrder } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination, type ListPaginationParams } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { filterStampsForOrder } from "@/lib/stamp-order";
import {
  listStampsPageForOrderBatch,
  resolveOrderStampBatchId,
} from "@/lib/stamps/list-stamps-for-order.server";
import { stampOrderPath } from "@/lib/stamp-nav";
import { batchesFromStampOrder } from "@/lib/uid-batch";

export async function StampOrderInventoryPanel({
  locale,
  order,
  pagination,
  stampBatchId,
}: {
  locale: Locale;
  order: StampOrder;
  pagination: ListPaginationParams;
  stampBatchId?: string;
}) {
  const batches = batchesFromStampOrder(order);
  const activeBatchId = resolveOrderStampBatchId(order, stampBatchId);

  if (!order.organizationId || !activeBatchId) {
    return (
      <p className="text-sm text-ink-soft">{t(locale, "inventory.empty")}</p>
    );
  }

  const stampsPage = await query((token) =>
    listStampsPageForOrderBatch(
      token,
      order.organizationId!,
      activeBatchId,
      pagination,
    ),
  );

  if (!stampsPage.ok) {
    return <SectionFailure locale={locale} error={stampsPage.error} />;
  }

  const stamps = filterStampsForOrder(stampsPage.data.data, order);
  const serverPagination = toServerPagination(
    stampsPage.data.pageInfo,
    pagination.pageSize,
    pagination.page,
  );

  return (
    <>
      {batches.length > 1 ? (
        <nav
          className="mb-4 flex flex-wrap gap-2"
          aria-label={t(locale, "stamps.batches")}
        >
          {batches.map((batch) => {
            const selected = batch.id === activeBatchId;
            return (
              <Link
                key={batch.id}
                href={stampOrderPath(order.id, {
                  stampBatchId: batch.id,
                  page: 1,
                  pageSize: pagination.pageSize,
                })}
                className={selected ? "btn btn-primary" : "btn btn-ghost"}
                aria-current={selected ? "page" : undefined}
              >
                {batch.batchNumber?.trim()
                  ? batch.batchNumber
                  : batch.id.slice(0, 8)}
              </Link>
            );
          })}
        </nav>
      ) : null}
      <GeneratedStampsGrid
        locale={locale}
        stamps={stamps}
        serverPagination={serverPagination}
        initialPageSize={pagination.pageSize}
      />
      <p className="mt-4 text-sm">
        <Link
          href={inventoryListHref("stamps", {
            organizationId: order.organizationId,
            batchId: activeBatchId,
          })}
          className="ui-link"
        >
          {t(locale, "nav.inventory")}
        </Link>
      </p>
    </>
  );
}