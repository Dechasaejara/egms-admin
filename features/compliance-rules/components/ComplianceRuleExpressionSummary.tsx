import {
  DetailField,
  DetailFieldGrid,
} from "@/components/ui/DetailLayout";
import type { ComplianceRule } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { verificationExpressionDefaults } from "@/features/compliance-rules/compliance-rule-form";

export function ComplianceRuleExpressionSummary({
  locale,
  rule,
}: {
  locale: Locale;
  rule: ComplianceRule;
}) {
  const expression = (rule.expression ?? {}) as Record<string, unknown>;

  if (rule.category === "VERIFICATION") {
    const values = verificationExpressionDefaults(expression);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "verification.scanCount")}
          value={String(values.scanCountThreshold)}
        />
        <DetailField
          label={t(locale, "verification.scanWindow")}
          value={String(values.scanCountWindowMinutes)}
        />
        <DetailField
          label={t(locale, "verification.distance")}
          value={String(values.distanceThresholdKm)}
        />
        <DetailField
          label={t(locale, "verification.travelWindow")}
          value={String(values.travelWindowMinutes)}
        />
        <DetailField
          label={t(locale, "verification.maxSpeed")}
          value={String(values.maxTravelSpeedKmh)}
        />
        <DetailField
          label={t(locale, "verification.severity")}
          value={
            typeof expression.severity === "string"
              ? expression.severity
              : rule.severity ?? "—"
          }
        />
      </DetailFieldGrid>
    );
  }

  const notes = typeof expression.notes === "string" ? expression.notes : undefined;
  return (
    <DetailField
      label={t(locale, "admin.expressionNotes")}
      value={notes ?? "—"}
    />
  );
}
