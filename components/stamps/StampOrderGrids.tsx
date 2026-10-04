import Link from "next/link";
import type { StampBatch, StampOrder, StampOrderItem } from "@/lib/api/types";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { stampBatchPath } from "@/lib/stamp-nav";
import { findItemIdForBatch, findStampOrderItem, stampOrderItemId } from "@/lib/stamp-order";
import { remainingIssueQty } from "@/lib/workflow";

export function StampOrderItemsGrid({
  locale,
  items,
}: {
  locale: Locale;
  items: StampOrderItem[];
}) {
  return (
    <DataGrid
      locale={locale}
      features={{ ...NESTED_GRID_FEATURES, edit: false }}
      exportFilename="egms-stamp-order-items"
      columns={[
        t(locale, "common.product"),
        t(locale, "stamps.productVariant"),
        t(locale, "stamps.productionLine"),
        t(locale, "common.markingType"),
        t(locale, "common.quantity"),
      ]}
      rowIds={items.map((line, index) => stampOrderItemId(line, index))}
      rows={items.map((line) => [
        line.product ? (
          <BilingualName
            key={`${line.productId}-product`}
            en={line.product.nameEn}
            am={line.product.nameAm}
            locale={locale}
          />
        ) : (
          <span key={`${line.productId}-product`} className="font-mono">
            {line.productId.slice(0, 8)}
          </span>
        ),
        line.productVariant ? (
          <BilingualName
            key={`${line.productVariantId}-variant`}
            en={line.productVariant.nameEn}
            am={line.productVariant.nameAm}
            locale={locale}
          />
        ) : (
          <span key={`${line.productId}-variant`}>—</span>
        ),
        line.productionLine ? (
          <span key={`${line.productionLineId}-line`}>
            {line.productionLine.lineCode
              ? `${line.productionLine.lineCode} · ${line.productionLine.name}`
              : line.productionLine.name}
          </span>
        ) : (
          <span key={`${line.productId}-line`}>—</span>
        ),
        line.markingType ? (
          <BilingualName
            key={`${line.markingTypeId}-marking`}
            en={line.markingType.nameEn}
            am={line.markingType.nameAm}
            locale={locale}
          />
        ) : (
          <span key={`${line.markingTypeId}-marking`} className="font-mono">
            {line.markingTypeId.slice(0, 8)}
          </span>
        ),
        formatQty(line.requestedQty, locale),
      ])}
      searchValues={items.map((line) =>
        [
          line.product?.nameEn,
          line.product?.nameAm,
          line.productId,
          line.productVariant?.nameEn,
          line.productVariant?.code,
          line.productionLine?.name,
          line.productionLine?.lineCode,
          line.markingType?.nameEn,
          line.markingType?.nameAm,
          line.markingTypeId,
          line.requestedQty,
        ]
          .filter((value) => value != null && value !== "")
          .join(" "),
      )}
      sortValues={items.map((line) => ({
        product: line.product?.nameEn ?? line.productId,
        variant: line.productVariant?.nameEn ?? line.productVariant?.code,
        line: line.productionLine?.lineCode ?? line.productionLine?.name,
        marking: line.markingType?.nameEn ?? line.markingTypeId,
        quantity: line.requestedQty,
      }))}
      empty={t(locale, "stamps.emptyItems")}
    />
  );
}

export function StampOrderBatchesGrid({
  locale,
  orderId,
  itemId,
  batches,
}: {
  locale: Locale;
  orderId: string;
  itemId: string;
  batches: StampBatch[];
}) {
  return (
    <DataGrid
      locale={locale}
      features={{ ...NESTED_GRID_FEATURES, edit: true }}
      exportFilename="egms-stamp-order-batches"
      viewHref="/stamps/batches/{id}"
      editHref="/stamps/batches/{id}"
      columns={batchGridColumns(locale)}
      rowIds={batches.map((batch) => batch.id)}
      rows={batches.map((batch) => batchGridRow(locale, batch))}
      searchValues={batches.map((batch) => batchGridSearch(batch))}
      sortValues={batches.map((batch) => batchGridSort(batch))}
      empty={t(locale, "stamps.emptyBatches")}
    />
  );
}

export function StampOrderAllBatchesGrid({
  locale,
  order,
  batches,
}: {
  locale: Locale;
  order: StampOrder;
  batches: StampBatch[];
}) {
  const items = order.items ?? [];
  const lineByBatch = new Map(
    batches.map((batch) => {
      const itemId = findItemIdForBatch(order, batch);
      const line = itemId ? findStampOrderItem(items, itemId) : undefined;
      return [batch.id, { itemId, line }] as const;
    }),
  );

  return (
    <DataGrid
      locale={locale}
      features={{ ...NESTED_GRID_FEATURES, edit: true }}
      exportFilename="egms-stamp-order-all-batches"
      viewHref="/stamps/batches/{id}"
      editHref="/stamps/batches/{id}"
      columns={[
        t(locale, "common.batch"),
        t(locale, "stamps.line"),
        ...batchGridColumns(locale).slice(1),
      ]}
      rowIds={batches.map((batch) => batch.id)}
      rows={batches.map((batch) => {
        const linked = lineByBatch.get(batch.id);
        const line = linked?.line;
        const itemId = linked?.itemId;
        return [
          <Link
            key={`${batch.id}-number`}
            href={stampBatchPath(batch.id)}
            className="page-crumb-link font-mono"
          >
            {batch.batchNumber ?? batch.id.slice(0, 8)}
          </Link>,
          line && itemId ? (
            <span key={`${batch.id}-line`}>{stampOrderItemTitle(locale, line)}</span>
          ) : (
            <span key={`${batch.id}-line`} className="text-ink-soft">
              —
            </span>
          ),
          ...batchGridRow(locale, batch).slice(1),
        ];
      })}
      searchValues={batches.map((batch) => {
        const linked = lineByBatch.get(batch.id);
        const line = linked?.line;
        return [
          batchGridSearch(batch),
          line?.product?.nameEn,
          line?.product?.nameAm,
          line?.markingType?.nameEn,
          line?.markingType?.nameAm,
        ]
          .filter(Boolean)
          .join(" ");
      })}
      sortValues={batches.map((batch) => {
        const line = lineByBatch.get(batch.id)?.line;
        return {
          ...batchGridSort(batch),
          line: line?.product?.nameEn ?? line?.productId ?? "",
        };
      })}
      empty={t(locale, "stamps.emptyBatches")}
    />
  );
}

function batchGridColumns(locale: Locale) {
  return [
    t(locale, "common.batch"),
    t(locale, "common.quantity"),
    t(locale, "common.remaining"),
    t(locale, "common.status"),
  ];
}

function batchGridRow(locale: Locale, batch: StampBatch) {
  return [
    <Link
      key={`${batch.id}-number`}
      href={stampBatchPath(batch.id)}
      className="page-crumb-link font-mono"
    >
      {batch.batchNumber ?? batch.id.slice(0, 8)}
    </Link>,
    formatQty(batch.quantity, locale),
    formatQty(remainingIssueQty(batch), locale),
    <StatusBadge key={`${batch.id}-status`} status={batch.status} locale={locale} />,
  ];
}

function batchGridSearch(batch: StampBatch) {
  return [batch.batchNumber, batch.id, batch.status, batch.quantity, batch.issuedQuantity]
    .filter((value) => value != null && value !== "")
    .join(" ");
}

function batchGridSort(batch: StampBatch) {
  return {
    batch: batch.batchNumber ?? batch.id,
    quantity: batch.quantity,
    remaining: remainingIssueQty(batch),
    status: batch.status,
  };
}

export function stampOrderItemTitle(locale: Locale, line: StampOrderItem) {
  if (line.product) {
    return locale === "am"
      ? line.product.nameAm || line.product.nameEn
      : line.product.nameEn || line.product.nameAm;
  }
  if (line.markingType) {
    return locale === "am"
      ? line.markingType.nameAm || line.markingType.nameEn
      : line.markingType.nameEn || line.markingType.nameAm;
  }
  return t(locale, "stamps.line");
}
