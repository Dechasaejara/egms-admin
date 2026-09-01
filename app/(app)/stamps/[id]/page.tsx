import {
  approveStampOrderAction,
  cancelStampOrderAction,
  rejectStampOrderAction,
  reviewStampOrderAction,
  submitStampOrderAction,
} from "@/lib/actions/stamps";
import { getStampOrder } from "@/lib/api/stamps";
import { listUidPolicies } from "@/lib/api/uid";
import { UidBatchGenerateForm } from "@/components/uid/UidBatchGenerateForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { PageHeader, StatusRail } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canApproveStamps,
  canCreateUid,
  canOrderStamps,
} from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { query, queryRecord } from "@/lib/query";
import {
  remainingIssueQty,
  STAMP_ORDER_RAIL,
  stampOrderActions,
} from "@/lib/workflow";

export default async function StampOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { id } = await params;
  const order = await queryRecord((token) => getStampOrder(token, id));
  if (!order.ok) {
    return <PageFailure locale={locale} error={order.error} />;
  }
  const actions = stampOrderActions(order.data.status);
  const policies = await query((token) =>
    listUidPolicies(token, { status: "ACTIVE" }),
  );
  const activePolicies = policies.ok ? policies.data : [];
  const rawBatches =
    order.data.batches?.length
      ? order.data.batches
      : (order.data.items ?? []).flatMap((item) => item.batches ?? []);
  const batches: IssuableStampBatch[] = rawBatches.map((batch) => ({
    ...batch,
    organizationId: order.data.organizationId,
    stampOrderId: order.data.id,
    orderNumber: order.data.orderNumber,
  }));
  const orderer = canOrderStamps(user);
  const approver = canApproveStamps(user);
  const generator = canCreateUid(user);

  return (
    <>
      <PageHeader
        title={order.data.orderNumber ?? t(locale, "stamps.order")}
        description={order.data.notes}
        status={order.data.status}
        locale={locale}
        meta={
          <span className="font-mono">
            {order.data.id}
          </span>
        }
      />
      <StatusRail steps={[...STAMP_ORDER_RAIL]} current={order.data.status} locale={locale} />
      <PageSection title={t(locale, "stamps.items")}>
        <ul className="text-sm">
          {(order.data.items ?? []).map((item, index) => (
            <li key={item.id ?? index} className="flex flex-col gap-1 border-b border-hairline py-2 sm:flex-row sm:justify-between">
              <BilingualName
                locale={locale}
                en={item.product?.nameEn ?? item.productId}
                am={item.product?.nameAm}
              />
              <span className="text-ink-soft">
                {item.markingType?.nameEn ?? item.markingTypeId} · {formatQty(item.requestedQty, locale)}
              </span>
            </li>
          ))}
        </ul>
      </PageSection>
      <PageSection title={t(locale, "stamps.batches")}>
        <ul className="space-y-4 text-sm">
          {batches.map((batch) => {
            const remaining = remainingIssueQty(batch);
            return (
              <li key={batch.id} className="border-b border-hairline pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono">
                    {batch.batchNumber ?? batch.id.slice(0, 8)} · {formatQty(batch.quantity, locale)}
                  </span>
                  <StatusBadge status={batch.status} locale={locale} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {t(locale, "common.issuedQty")} {formatQty(batch.issuedQuantity, locale)} · {t(locale, "common.remaining")} {formatQty(remaining, locale)}
                </p>
                {generator && remaining > 0 ? (
                  <UidBatchGenerateForm
                    locale={locale}
                    batch={batch}
                    policies={activePolicies}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
        {policies.ok ? null : <SectionFailure locale={locale} error={policies.error} />}
        <p className="text-xs text-ink-soft">{t(locale, "stamps.generateHint")}</p>
      </PageSection>
      <PageSection>
        <div className="flex flex-wrap gap-4">
        {orderer && actions.submit ? (
          <WorkflowForm locale={locale} action={submitStampOrderAction.bind(null, id)} label={t(locale, "actions.submit")} variant="ghost" />
        ) : null}
        {approver && actions.review ? (
          <WorkflowForm locale={locale} action={reviewStampOrderAction.bind(null, id)} label={t(locale, "actions.review")} needsReason />
        ) : null}
        {approver && actions.approve ? (
          <WorkflowForm locale={locale} action={approveStampOrderAction.bind(null, id)} label={t(locale, "actions.approve")} needsReason />
        ) : null}
        {approver && actions.reject ? (
          <WorkflowForm locale={locale} action={rejectStampOrderAction.bind(null, id)} label={t(locale, "actions.reject")} variant="danger" needsReason />
        ) : null}
        {orderer && actions.cancel ? (
          <WorkflowForm locale={locale} action={cancelStampOrderAction.bind(null, id)} label={t(locale, "actions.cancel")} variant="danger" needsReason />
        ) : null}
        </div>
      </PageSection>
    </>
  );
}
