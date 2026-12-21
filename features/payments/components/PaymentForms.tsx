import {
  markPaymentPaidAction,
  runUsageInvoicesAction,
} from "@/features/payments/actions";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function RunUsageInvoicesForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={runUsageInvoicesAction} locale={locale} className="grid gap-4">
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.runInvoices")}
      </SubmitButton>
    </MutationForm>
  );
}

export function MarkPaymentPaidForm({
  locale,
  paymentId,
}: {
  locale: Locale;
  paymentId: string;
}) {
  return (
    <MutationForm
      action={markPaymentPaidAction.bind(null, paymentId)}
      locale={locale}
      className="grid gap-4"
    >
      <TextField
        label={t(locale, "ops.providerReference")}
        name="providerReference"
        required
        autoComplete="off"
      />
      <TextField
        label={t(locale, "ops.notes")}
        name="notes"
        autoComplete="off"
      />
      <SubmitButton locale={locale}>{t(locale, "ops.markPaid")}</SubmitButton>
    </MutationForm>
  );
}
