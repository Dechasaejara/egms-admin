import { resolveComplianceCaseAction } from "@/features/compliance/actions";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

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
