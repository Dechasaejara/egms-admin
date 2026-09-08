import { Field } from "@/components/ui/Bilingual";
import { t, type Locale } from "@/lib/i18n";
import { verificationExpressionDefaults } from "@/lib/compliance-rule-form";

export function VerificationRuleExpressionFields({
  locale,
  expression,
  spanClassName = "page-form-grid-span-2",
}: {
  locale: Locale;
  expression?: Record<string, unknown> | null;
  spanClassName?: string;
}) {
  const defaults = verificationExpressionDefaults(expression);

  return (
    <>
      <Field label={t(locale, "verification.scanCount")}>
        <input
          className="field"
          name="scanCountThreshold"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.scanCountThreshold}
          required
        />
      </Field>
      <Field label={t(locale, "verification.scanWindow")}>
        <input
          className="field"
          name="scanCountWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.scanCountWindowMinutes}
          required
        />
      </Field>
      <Field label={t(locale, "verification.distance")}>
        <input
          className="field"
          name="distanceThresholdKm"
          type="number"
          min={0}
          step={0.1}
          defaultValue={defaults.distanceThresholdKm}
          required
        />
      </Field>
      <Field label={t(locale, "verification.travelWindow")}>
        <input
          className="field"
          name="travelWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={defaults.travelWindowMinutes}
          required
        />
      </Field>
      <Field label={t(locale, "verification.maxSpeed")}>
        <input
          className="field"
          name="maxTravelSpeedKmh"
          type="number"
          min={0}
          step={1}
          defaultValue={defaults.maxTravelSpeedKmh}
          required
        />
      </Field>
      <p className={`text-sm text-ink-soft ${spanClassName}`}>
        {t(locale, "admin.verificationRuleExpressionHint")}
      </p>
    </>
  );
}

export function GeneralRuleExpressionFields({
  locale,
  expression,
  spanClassName = "page-form-grid-span-2",
}: {
  locale: Locale;
  expression?: Record<string, unknown> | null;
  spanClassName?: string;
}) {
  const notes =
    expression && typeof expression.notes === "string" ? expression.notes : "";

  return (
    <div className={spanClassName}>
      <Field label={t(locale, "admin.expressionNotes")}>
        <textarea
          className="field min-h-24"
          name="expressionNotes"
          defaultValue={notes}
          placeholder={t(locale, "admin.expressionNotesPlaceholder")}
        />
      </Field>
      <p className="mt-2 text-sm text-ink-soft">{t(locale, "admin.generalRuleExpressionHint")}</p>
    </div>
  );
}
