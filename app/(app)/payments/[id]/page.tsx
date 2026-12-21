import { notFound } from "next/navigation";
import { markPaymentPaidAction } from "@/lib/actions/operations";
import { getOrganizationPayment, listAdminPayments } from "@/lib/api/payments";
import type { PaymentIntent } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canManagePayments, canReadPayments } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const PAYABLE = new Set(["PENDING", "PROCESSING", "FAILED"]);

export default async function PaymentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadPayments(user)) return <ForbiddenState locale={locale} />;

    const queryParams = await searchParams;
  const national = canManagePayments(user);
  let payment: PaymentIntent;

  if (national) {
    const payments = await query((token) => listAdminPayments(token));
    if (!payments.ok) return <PageFailure locale={locale} error={payments.error} />;
    const found = payments.data.find((item) => item.id === id);
    if (!found) notFound();
    payment = found;
  } else {
    const organizationId =
      user.organizationId || (await resolveOrganizationScope(queryParams.organizationId));
    if (!organizationId) notFound();
    const record = await queryRecord((token) =>
      getOrganizationPayment(token, organizationId, id),
    );
    if (!record.ok) return <PageFailure locale={locale} error={record.error} />;
    payment = record.data;
  }

  const payable = national && PAYABLE.has((payment.status ?? "").toUpperCase());

  return (
    <>
      <PageHeader
        locale={locale}
        title={payment.metadata?.periodKey ?? id.slice(0, 8)}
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
              <DetailField label={t(locale, "ops.stampCount")} value={payment.metadata?.stampCount ?? "—"} />
              <DetailField label={t(locale, "ops.period")} value={payment.metadata?.periodKey} />
              <DetailField label={t(locale, "common.organization")} value={payment.organizationId} mono />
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
                  rowIds={payment.metadata.lines.map((line, index) => `${line.productId ?? "line"}-${index}`)}
                  rows={payment.metadata.lines.map((line, index) => [
                    <span key={`${index}-p`} className="font-mono">{line.productId ?? "—"}</span>,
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
            {payable ? (
              <MutationForm
                action={markPaymentPaidAction.bind(null, payment.id)}
                locale={locale}
                className="grid gap-4"
              >
                <Field label={t(locale, "ops.providerReference")}>
                  <input className="field" name="providerReference" required autoComplete="off" />
                </Field>
                <Field label={t(locale, "ops.notes")}>
                  <input className="field" name="notes" autoComplete="off" />
                </Field>
                <SubmitButton locale={locale}>{t(locale, "ops.markPaid")}</SubmitButton>
              </MutationForm>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
