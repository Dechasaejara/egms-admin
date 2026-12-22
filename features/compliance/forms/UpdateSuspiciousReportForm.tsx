import { updateSuspiciousReportAction } from "@/features/compliance/actions";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SUSPICIOUS_REPORT_STATUSES } from "@/features/compliance/schemas";
import { t, type Locale } from "@/lib/i18n";

export function UpdateSuspiciousReportForm({
  locale,
  reportId,
  status,
}: {
  locale: Locale;
  reportId: string;
  status?: string;
}) {
  return (
    <MutationForm
      action={updateSuspiciousReportAction.bind(null, reportId)}
      locale={locale}
      className="page-form-grid max-w-xl"
      successMessage={t(locale, "verification.reportComplete")}
    >
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        required
        defaultValue={status}
        options={SUSPICIOUS_REPORT_STATUSES.map((item) => ({
          value: item,
          label: t(locale, `status.${item}`),
        }))}
      />
      <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
