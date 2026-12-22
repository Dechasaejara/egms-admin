import { approveProfileAction } from "@/lib/actions/operations";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function ApprovePhysicalProfileForm({
  locale,
  defaultProfileId,
}: {
  locale: Locale;
  defaultProfileId?: string;
}) {
  return (
    <MutationForm action={approveProfileAction} locale={locale} className="page-panel page-form-grid max-w-xl">
      <Field label={t(locale, "ops.profileId")}>
        <input
          className="field font-mono"
          name="profileId"
          required
          autoComplete="off"
          defaultValue={defaultProfileId ?? ""}
        />
      </Field>
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.approveProfile")}
      </SubmitButton>
    </MutationForm>
  );
}
