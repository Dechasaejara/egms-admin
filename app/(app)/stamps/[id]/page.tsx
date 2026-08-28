import {
  approveStampOrderAction,
  cancelStampOrderAction,
  rejectStampOrderAction,
  reviewStampOrderAction,
  submitStampOrderAction,
} from "@/lib/actions/stamps";
import { generateUidBatchAction } from "@/lib/actions/uid";
import { getStampOrder } from "@/lib/api/stamps";
import { listUidPolicies } from "@/lib/api/uid";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader, StatusRail } from "@/components/ui/PageHeader";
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
  const matchingPolicies = policies.ok
    ? policies.data.filter(
        (policy) =>
          !policy.organizationId ||
          policy.organizationId === order.data.organizationId,
      )
    : [];
  const batches =
    order.data.batches?.length
      ? order.data.batches
      : (order.data.items ?? []).flatMap((item) => item.batches ?? []);
  const orderer = canOrderStamps(user);
  const approver = canApproveStamps(user);
  const generator = canCreateUid(user);

  return (
    <div className="space-y-8">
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
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "stamps.items")}</h2>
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
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t(locale, "stamps.batches")}</h2>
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
                  <MutationForm
                    action={generateUidBatchAction}
                    locale={locale}
                    className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2"
                  >
                    <input type="hidden" name="stampBatchId" value={batch.id} />
                    <Field label={t(locale, "common.quantityCap")}>
                      <input
                        className="field"
                        name="quantity"
                        type="number"
                        min={1}
                        max={5000}
                        defaultValue={Math.min(remaining, 5000)}
                      />
                    </Field>
                    <Field label={t(locale, "common.policy")}>
                      <select className="field" name="serializationRuleId" defaultValue="">
                        <option value="">{t(locale, "common.autoPolicy")}</option>
                        {matchingPolicies.map((policy) => (
                          <option key={policy.id} value={policy.id}>
                            {policy.code}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <SubmitButton locale={locale} className="btn btn-primary sm:col-span-2 sm:w-fit">
                      {t(locale, "common.generate")}
                    </SubmitButton>
                  </MutationForm>
                ) : null}
              </li>
            );
          })}
        </ul>
        {policies.ok ? null : <SectionFailure locale={locale} error={policies.error} />}
        <p className="mt-3 text-xs text-ink-soft">{t(locale, "stamps.generateHint")}</p>
      </section>
      <section className="card flex flex-wrap gap-4 p-5">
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
      </section>
    </div>
  );
}
