import { assignComplianceCaseAction } from "@/features/compliance/actions";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
