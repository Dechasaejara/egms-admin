import { taxAnalyticsMetricKey } from "@/lib/tax-analytics";
import { t, type Locale } from "@/lib/i18n";

export function analyticsMetricLabel(locale: Locale, metricCode: string) {
  const taxKey = taxAnalyticsMetricKey(metricCode);
  const taxLabel = t(locale, taxKey);
  if (taxLabel !== taxKey) return taxLabel;

  const analyticsKey = `analytics.metrics.${metricCode.replace(/\./g, "_")}`;
  const analyticsLabel = t(locale, analyticsKey);
  return analyticsLabel === analyticsKey ? metricCode : analyticsLabel;
}
