import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import {
  findAdminPaymentForFeature,
  getOrganizationPaymentForFeature,
} from "@/features/payments/api";
import { MarkPaymentPaidForm } from "@/features/payments/components/PaymentForms";
import { isPayablePaymentStatus } from "@/features/payments/schemas";
import type { AuthUser, PaymentIntent } from "@/lib/api/types";
import { canManagePayments, canReadPayments } from "@/lib/auth/permissions";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import { normalizeStatus } from "@/features/workflows/workflow";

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
  const periodLabel = payment.metadata?.periodKey ?? paymentId.slice(0, 8);
  const amountLabel =
    `${payment.amount ?? "—"} ${payment.currency ?? ""}`.trim();
  const lines = payment.metadata?.lines ?? [];
  const paid = normalizeStatus(payment.status) === "PAID";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/payments"
        parentLabel={t(locale, "nav.payments")}
        currentLabel={periodLabel}
        entityCode={paymentId.slice(0, 8)}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="record"
        ariaLabel={t(locale, "common.entitySummary")}
        title={periodLabel}
        subtitle={amountLabel}
        verified={paid}
        verifiedLabel={t(locale, "common.verified")}
        status={payment.status}
        meta={[
          {
            id: "amount",
            label: t(locale, "ops.amount"),
            value: amountLabel,
            icon: "record",
          },
          {
            id: "stamps",
            label: t(locale, "ops.stampCount"),
            value: payment.metadata?.stampCount ?? undefined,
            icon: "stamp",
          },
          {
            id: "period",
            label: t(locale, "ops.period"),
            value: payment.metadata?.periodKey,
            icon: "calendar",
          },
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: payment.organizationId,
            icon: "org",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "amount",
            label: t(locale, "ops.amount"),
            value: amountLabel,
            tone: "primary",
            icon: "record",
            tabId: "payment-overview",
          },
          {
            id: "stamps",
            label: t(locale, "ops.stampCount"),
            value: payment.metadata?.stampCount ?? "—",
            tone: "blue",
            icon: "stamp",
            tabId: "payment-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="payment-overview"
              title={t(locale, "ops.paymentOverviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "ops.paymentOverviewTitle")}
                    description={t(locale, "ops.paymentOverviewHint")}
                    icon="record"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="record"
                        label={t(locale, "ops.amount")}
                        value={amountLabel}
                      />
                      <DetailField
                        icon="stamp"
                        label={t(locale, "ops.stampCount")}
                        value={payment.metadata?.stampCount ?? "—"}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "ops.period")}
                        value={payment.metadata?.periodKey}
                      />
                      <DetailField
                        icon="org"
                        label={t(locale, "common.organization")}
                        value={payment.organizationId}
                        mono
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "ops.paymentLifecycle")}
                    description={t(locale, "ops.paymentLifecycleHint")}
                    status={payment.status}
                    statusMessage={
                      <>
                        {t(locale, "ops.paymentStatusCurrently")}{" "}
                        <strong>{titleCase(payment.status ?? "")}</strong>
                      </>
                    }
                  >
                    {model.data.payable ? (
                      <MarkPaymentPaidForm locale={locale} paymentId={payment.id} />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>
            {lines.length ? (
              <DetailTabTableCard
                id="payment-lines"
                title={t(locale, "ops.lines")}
                tabIcon="line"
                recordsLabel={t(locale, "common.recordsShown", {
                  count: String(lines.length),
                })}
              >
                <DataGrid
                  locale={locale}
                  features={NESTED_GRID_FEATURES}
                  columns={[
                    t(locale, "common.product"),
                    t(locale, "ops.stampCount"),
                    t(locale, "ops.unitPrice"),
                    t(locale, "ops.amount"),
                  ]}
                  rowIds={lines.map(
                    (line, index) => `${line.productId ?? "line"}-${index}`,
                  )}
                  rows={lines.map((line, index) => [
                    <span key={`${index}-p`} className="font-mono">
                      {line.productId ?? "—"}
                    </span>,
                    line.stampCount ?? "—",
                    line.unitPrice ?? "—",
                    line.amount ?? "—",
                  ])}
                  empty={t(locale, "grid.noResults")}
                />
              </DetailTabTableCard>
            ) : null}
          </>
        }
      />
    </>
  );
}