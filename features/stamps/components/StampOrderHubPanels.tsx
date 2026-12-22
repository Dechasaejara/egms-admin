import Link from "next/link";
import { GeneratedStampsGrid } from "@/features/stamps/components/GeneratedStampsGrid";
import { StampGenerationChunkProgress } from "@/features/stamps/components/StampGenerationProgress";
import { inventoryListHref } from "@/features/inventory/components/InventoryListTabNav";
import { ButtonLink } from "@/components/ui/Button";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { StampOrder, StampOrderAutoGeneration } from "@/lib/api/types";
import {
  buildChunkProgressView,
  fetchActiveStampBatchGeneration,
  generationProgressVisible,
} from "@/features/stamps/lib/stamp-chunk-progress";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination, type ListPaginationParams } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { filterStampsForOrder } from "@/lib/stamp-order";
import {
  listStampsPageForOrderBatch,
  resolveOrderStampBatchId,
} from "@/lib/stamps/list-stamps-for-order.server";
import { stampBatchesListPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";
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

export function StampOrderAutoGenerationPanel({
  locale,
  order,
}: {
  locale: Locale;
  order: StampOrder;
}) {
  const auto: StampOrderAutoGeneration | undefined = order.autoGeneration;
  if (!auto?.status || auto.status === "DISABLED") return null;

  const batches = auto.batches ?? [];
  const partial = auto.status === "PARTIAL";

  return (
    <DetailPanel
      title={t(locale, "stamps.autoGenerationTitle")}
      description={t(locale, "stamps.autoGenerationBody")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          status={partial ? "PARTIAL" : auto.status}
          locale={locale}
        />
        {auto.message ? (
          <p className="text-sm text-ink-soft">{auto.message}</p>
        ) : null}
      </div>
      {partial ? (
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "stamps.autoGenerationPartial")}</p>
      ) : null}
      {batches.length > 0 ? (
        <ul className="mt-3 space-y-2 text-sm">
          {batches.map((row) => (
              <li
                key={row.stampBatchId}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2 last:border-0"
              >
                <span className="font-mono">{row.stampBatchId.slice(0, 8)}</span>
                <StatusBadge status={row.status ?? "UNKNOWN"} locale={locale} />
                {row.message ? (
                  <span className="text-xs text-ink-soft">{row.message}</span>
                ) : null}
                <Link
                  href={`/stamps/batches/${row.stampBatchId}`}
                  className="ui-link text-xs"
                >
                  {t(locale, "uid.batchesTitle")}
                </Link>
                {row.jobId ? (
                  <Link href={stampJobPath(row.jobId)} className="ui-link text-xs font-mono">
                    {t(locale, "stamps.autoGenerationJobLink")}
                  </Link>
                ) : null}
              </li>
          ))}
        </ul>
      ) : null}
      {partial ? (
        <ButtonLink href={stampBatchesListPath()} variant="ghost" className="mt-3">
          {t(locale, "stamps.autoGenerationManual")}
        </ButtonLink>
      ) : null}
    </DetailPanel>
  );
}

export async function StampGenerationHeaderSlot({
  locale,
  batches,
  approved,
  preferredBatchId,
}: {
  locale: Locale;
  batches: IssuableStampBatch[];
  approved: boolean;
  preferredBatchId?: string;
}) {
  if (!approved || !batches.length) return null;

  const loaded = await query((token) =>
    fetchActiveStampBatchGeneration(token, batches, preferredBatchId),
  );
  if (!loaded.ok || !loaded.data) return null;

  const { batch, progress, polling } = loaded.data;
  if (!generationProgressVisible(progress, batch)) return null;

  const view = buildChunkProgressView(progress);
  if (!view) return null;

  return (
    <StampGenerationChunkProgress
      locale={locale}
      active={polling}
      totalChunks={view.totalChunks}
      completedPercent={view.completedPercent}
      inFlightCount={view.inFlightCount}
      summary={view.summary}
      segments={view.segments}
    />
  );
}
