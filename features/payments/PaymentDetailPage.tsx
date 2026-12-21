import "server-only";

import { notFound } from "next/navigation";
import {
  findAdminPaymentForFeature,
  getOrganizationPaymentForFeature,
} from "@/features/payments/api";
import { MarkPaymentPaidForm } from "@/features/payments/components/PaymentForms";
import { isPayablePaymentStatus } from "@/features/payments/schemas";
import type { AuthUser, PaymentIntent } from "@/lib/api/types";
import { canManagePayments, canReadPayments } from "@/lib/auth/permissions";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";

type PaymentDetailModel = {
  payment: PaymentIntent;
  payable: boolean;
};

async function loadPaymentDetailModel(
  actor: AuthUser,
  id: string,
  organizationIdParam?: string,
): Promise<FeatureResult<PaymentDetailModel>> {
  if (!canReadPayments(actor)) return { kind: "forbidden" };

  const national = canManagePayments(actor);
  let payment: PaymentIntent;

  if (national) {
    const found = await query((token) => findAdminPaymentForFeature(token, id));
    if (!found.ok) return { kind: "error", error: found.error };
    if (!found.data) notFound();
    payment = found.data;
  } else {
    const organizationId =
      actor.organizationId ||
      (await resolveOrganizationScope(organizationIdParam));
    if (!organizationId) notFound();
    const record = await queryRecord((token) =>
      getOrganizationPaymentForFeature(token, organizationId, id),
    );
    if (!record.ok) return { kind: "error", error: record.error };
    payment = record.data;
  }

  return {
    kind: "ok",
    data: {
      payment,
      payable: national && isPayablePaymentStatus(payment.status),
    },
  };
}

export async function PaymentDetailPage({
  locale,
  actor,
  paymentId,
  organizationId,
}: {
  locale: Locale;
  actor: AuthUser;
  paymentId: string;
  organizationId?: string;
}) {
  const model = await loadPaymentDetailModel(actor, paymentId, organizationId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const payment = model.data.payment;
  return (
    <>
      <PageHeader
        locale={locale}
        title={payment.metadata?.periodKey ?? paymentId.slice(0, 8)}
        status={payment.status}
        description={t(locale, "ops.paymentsBody")}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "ops.amount")}
                value={`${payment.amount ?? "—"} ${payment.currency ?? ""}`.trim()}
              />
              <DetailField
                label={t(locale, "ops.stampCount")}
                value={payment.metadata?.stampCount ?? "—"}
              />
              <DetailField
                label={t(locale, "ops.period")}
                value={payment.metadata?.periodKey}
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={payment.organizationId}
                mono
              />
            </DetailFieldGrid>
            {payment.metadata?.lines?.length ? (
              <div className="mt-4">
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  columns={[
                    t(locale, "common.product"),
                    t(locale, "ops.stampCount"),
                    t(locale, "ops.unitPrice"),
                    t(locale, "ops.amount"),
                  ]}
                  rowIds={payment.metadata.lines.map(
                    (line, index) => `${line.productId ?? "line"}-${index}`,
                  )}
                  rows={payment.metadata.lines.map((line, index) => [
                    <span key={`${index}-p`} className="font-mono">
                      {line.productId ?? "—"}
                    </span>,
                    line.stampCount ?? "—",
                    line.unitPrice ?? "—",
                    line.amount ?? "—",
                  ])}
                  empty={t(locale, "grid.noResults")}
                />
              </div>
            ) : null}
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "ops.markPaid")}>
            {model.data.payable ? (
              <MarkPaymentPaidForm locale={locale} paymentId={payment.id} />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
