import Link from "next/link";
import { UidBatchGenerateForm } from "@/components/uid/UidBatchGenerateForm";
import { stampOrderItemTitle } from "@/components/stamps/StampOrderGrids";
import { ButtonLink } from "@/components/ui/Button";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { StampOrder, StampOrderItem, UidPolicy } from "@/lib/api/types";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { inventoryListHref } from "@/components/inventory/InventoryListTabNav";
import { stampBatchPath, stampBatchesListPath, stampOrderPath } from "@/lib/stamp-nav";
import {
  stampOrderBatchPath,
  stampOrderBreadcrumbLabels,
} from "@/lib/stamp-order";
import { remainingIssueQty } from "@/lib/workflow";

export function UidStampBatchDetail({
  locale,
  batch,
  policies,
  canGenerate,
  order,
  itemId,
  line,
}: {
  locale: Locale;
  batch: IssuableStampBatch;
  policies: UidPolicy[];
  canGenerate: boolean;
  order?: StampOrder;
  itemId?: string;
  line?: StampOrderItem;
}) {
  const remaining = remainingIssueQty(batch);
  const title = batch.batchNumber ?? batch.id.slice(0, 8);
  const nestedBatchPath =
    batch.stampOrderId && itemId
      ? stampOrderBatchPath(batch.stampOrderId, itemId, batch.id)
      : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        title={title}
        description={t(locale, "uid.stampBatchBody")}
        status={batch.status}
        breadcrumbLabels={
          order && itemId && line
            ? stampOrderBreadcrumbLabels(locale, order, itemId, line, batch)
            : undefined
        }
        meta={
          <>
            {order ? (
              <Link href={stampOrderPath(order.id)} className="page-crumb-link">
                {order.orderNumber ?? t(locale, "stamps.order")}
              </Link>
            ) : null}
            {order && line ? (
              <span className="text-ink-soft">{stampOrderItemTitle(locale, line)}</span>
            ) : null}
            <span className="font-mono">{batch.id.slice(0, 8)}</span>
            {batch.createdAt ? (
              <span>
                · {t(locale, "common.created")} {formatDate(batch.createdAt, locale)}
              </span>
            ) : null}
          </>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                {order && line ? (
                  <DetailField
                    label={t(locale, "stamps.line")}
                    value={stampOrderItemTitle(locale, line)}
                  />
                ) : null}
                <DetailField
                  label={t(locale, "common.batch")}
                  value={
                    nestedBatchPath ? (
                      <Link href={nestedBatchPath} className="page-crumb-link font-mono">
                        {batch.batchNumber ?? batch.id}
                      </Link>
                    ) : (
                      batch.batchNumber ?? batch.id
                    )
                  }
                  mono={!nestedBatchPath}
                />
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={batch.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "common.quantity")}
                  value={formatQty(batch.quantity, locale)}
                />
                <DetailField
                  label={t(locale, "common.issuedQty")}
                  value={formatQty(batch.issuedQuantity, locale)}
                />
                <DetailField
                  label={t(locale, "common.remaining")}
                  value={formatQty(remaining, locale)}
                />
                {batch.stampOrderId ? (
                  <DetailField
                    label={t(locale, "stamps.order")}
                    value={
                      <Link href={stampOrderPath(batch.stampOrderId)} className="page-crumb-link">
                        {batch.orderNumber ?? batch.stampOrderId}
                      </Link>
                    }
                  />
                ) : null}
                {order && line ? (
                  <DetailField
                    label={t(locale, "stamps.line")}
                    value={stampOrderItemTitle(locale, line)}
                  />
                ) : null}
              </DetailFieldGrid>
            </DetailPanel>

            {canGenerate && remaining > 0 ? (
              <DetailPanel
                title={t(locale, "uid.generateTitle")}
                description={t(locale, "stamps.generateHint")}
              >
                <UidBatchGenerateForm
                  locale={locale}
                  batch={batch}
                  policies={policies}
                  returnPath={nestedBatchPath ?? stampBatchPath(batch.id)}
                />
              </DetailPanel>
            ) : null}

          </>
        }
        aside={
          remaining <= 0 || (canGenerate && remaining > 0) ? (
            <LifecycleAside
              locale={locale}
              title={t(locale, "stamps.lifecycle")}
              description={
                remaining <= 0
                  ? t(locale, "stamps.batchFullyIssued")
                  : t(locale, "uid.batchesGenerateHint")
              }
            >
              {remaining <= 0 ? (
                <LifecycleNextStep>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href={inventoryListHref("stamps", {
                        organizationId: order?.organizationId ?? batch.organizationId,
                        batchId: batch.id,
                      })}
                      className="btn btn-primary"
                    >
                      {t(locale, "nav.inventory")}
                    </Link>
                    <Link href={stampBatchesListPath()} className="btn btn-ghost">
                      {t(locale, "nav.issueUids")}
                    </Link>
                    {nestedBatchPath ? (
                      <Link href={nestedBatchPath} className="btn btn-ghost">
                        {t(locale, "stamps.batch")}
                      </Link>
                    ) : null}
                  </div>
                </LifecycleNextStep>
              ) : (
                <LifecycleNextStep>
                  <Link href={stampBatchesListPath()} className="btn btn-ghost">
                    {t(locale, "nav.issueUids")}
                  </Link>
                </LifecycleNextStep>
              )}
            </LifecycleAside>
          ) : null
        }
      />
    </>
  );
}
