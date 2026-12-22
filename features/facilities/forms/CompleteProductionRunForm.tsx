import { completeProductionRunAction } from "@/lib/actions/production-runs";
import { Field } from "@/components/ui/Bilingual";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CompleteProductionRunForm({
  locale,
  facilityId,
  lineId,
  runId,
}: {
  locale: Locale;
  facilityId: string;
  lineId: string;
  runId: string;
}) {
  return (
    <MutationForm
      action={completeProductionRunAction.bind(null, facilityId, lineId, runId)}
      locale={locale}
      className={lifecycleFormClass}
    >
      <Field label={t(locale, "productionRuns.actualQuantity")}>
        <input
          className="field"
          name="actualQuantity"
          type="number"
          min={0}
          step={1}
          required
        />
      </Field>
      <SubmitButton locale={locale}>
        {t(locale, "productionRuns.complete")}
      </SubmitButton>
    </MutationForm>
  );
}
