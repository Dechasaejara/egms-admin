import {
  FORM_GRID_FULL_CLASS,
  FormGridItem,
  FormGridRow,
} from "@/components/ui/FormGrid";
import { TextArea, TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import { verificationExpressionDefaults } from "@/features/compliance-rules/compliance-rule-form";

export function VerificationRuleExpressionFields({
  locale,
  expression,
}: {
  locale: Locale;
  expression?: Record<string, unknown> | null;
}) {
  const defaults = verificationExpressionDefaults(expression);

  return (
    <>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "verification.scanCount")}
          name="scanCountThreshold"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.scanCountThreshold}
          required
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "verification.scanWindow")}
          name="scanCountWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.scanCountWindowMinutes}
          required
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "verification.distance")}
          name="distanceThresholdKm"
          type="number"
          min={0}
          step={0.1}
          defaultValue={defaults.distanceThresholdKm}
          required
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "verification.travelWindow")}
          name="travelWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.travelWindowMinutes}
          required
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "verification.maxSpeed")}
          name="maxTravelSpeedKmh"
          type="number"
          min={0}
          step={1}
          defaultValue={defaults.maxTravelSpeedKmh}
          required
        />
      </FormGridItem>
      <FormGridRow>
        <p className={`text-sm text-ink-soft ${FORM_GRID_FULL_CLASS}`}>
          {t(locale, "admin.verificationRuleExpressionHint")}
        </p>
      </FormGridRow>
    </>
  );
}

export function GeneralRuleExpressionFields({
  locale,
  expression,
}: {
  locale: Locale;
  expression?: Record<string, unknown> | null;
}) {
  const notes =
    expression && typeof expression.notes === "string" ? expression.notes : "";

  return (
    <FormGridRow>
      <TextArea
        label={t(locale, "admin.expressionNotes")}
        name="expressionNotes"
        defaultValue={notes}
        placeholder={t(locale, "admin.expressionNotesPlaceholder")}
        className="min-h-24"
      />
      <p className="mt-2 text-sm text-ink-soft">
        {t(locale, "admin.generalRuleExpressionHint")}
      </p>
    </FormGridRow>
  );
}
