import { notFound } from "next/navigation";
import { markPaymentPaidAction } from "@/lib/actions/operations";
import { listAdminPayments } from "@/lib/api/payments";
import { Field } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

const PAYABLE = new Set(["PENDING", "PROCESSING", "FAILED"]);

export default async function PaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const payments = await query((token) => listAdminPayments(token));
  if (!payments.ok) return <PageFailure locale={locale} error={payments.error} />;
  const payment = payments.data.find((item) => item.id === id);
  if (!payment) notFound();
  const payable = PAYABLE.has((payment.status ?? "").toUpperCase());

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
              <DetailField label={t(locale, "ops.amount")} value={`${payment.amount ?? "—"} ${payment.currency ?? ""}`.trim()} />
              <DetailField label={t(locale, "ops.stampCount")} value={String(payment.metadata?.stampCount ?? "—")} />
              <DetailField label={t(locale, "ops.period")} value={payment.metadata?.periodKey} />
              <DetailField label={t(locale, "common.organization")} value={payment.organizationId} mono />
            </DetailFieldGrid>
            {payment.metadata?.lines?.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-ink-soft">
                      <th className="py-2 pr-3">{t(locale, "common.product")}</th>
                      <th className="py-2 pr-3">{t(locale, "ops.stampCount")}</th>
                      <th className="py-2 pr-3">{t(locale, "ops.unitPrice")}</th>
                      <th className="py-2">{t(locale, "ops.amount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payment.metadata.lines.map((line, index) => (
                      <tr key={`${line.productId ?? index}`}>
                        <td className="py-2 pr-3 font-mono">{line.productId ?? "—"}</td>
                        <td className="py-2 pr-3">{line.stampCount ?? "—"}</td>
                        <td className="py-2 pr-3">{line.unitPrice ?? "—"}</td>
                        <td className="py-2">{line.amount ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </DetailPanel>
        }
        aside={
          payable ? (
            <MutationForm
              action={markPaymentPaidAction.bind(null, payment.id)}
              locale={locale}
              className="card grid gap-4 p-5"
            >
              <Field label={t(locale, "ops.providerReference")}>
                <input className="field" name="providerReference" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "ops.notes")}>
                <input className="field" name="notes" autoComplete="off" />
              </Field>
              <SubmitButton locale={locale}>{t(locale, "ops.markPaid")}</SubmitButton>
            </MutationForm>
          ) : null
        }
      />
    </>
  );
}
