import { assignComplianceCaseAction, resolveComplianceCaseAction, updateSuspiciousReportAction } from "@/features/compliance/actions";
import { SUSPICIOUS_REPORT_STATUSES } from "@/features/compliance/schemas";
import { DropdownField } from "@/components/ui/Dropdown";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function AssignComplianceCaseForm({
  locale,
  caseId,
}: {
  locale: Locale;
  caseId: string;
}) {
  return (
    <MutationForm
      action={assignComplianceCaseAction.bind(null, caseId)}
      locale={locale}
      className={lifecycleFormClass}
    >
      <TextField
        label={t(locale, "compliance.assignOfficer")}
        name="officerUserId"
        required
        autoComplete="off"
        className="font-mono"
      />
      <SubmitButton locale={locale}>{t(locale, "compliance.assign")}</SubmitButton>
    </MutationForm>
  );
}

export function ResolveComplianceCaseForm({
  locale,
  caseId,
}: {
  locale: Locale;
  caseId: string;
}) {
  return (
    <MutationForm
      action={resolveComplianceCaseAction.bind(null, caseId)}
      locale={locale}
      className={lifecycleFormClass}
    >
      <TextArea
        label={t(locale, "compliance.resolution")}
        name="resolution"
        required
        className="min-h-24"
      />
      <SubmitButton locale={locale}>{t(locale, "compliance.resolve")}</SubmitButton>
    </MutationForm>
  );
}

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
