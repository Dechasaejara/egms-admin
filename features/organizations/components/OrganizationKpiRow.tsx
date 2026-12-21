import type { ReactNode } from "react";
import {
  KpiWidget,
  KpiWidgetGrid,
  type KpiWidgetTone,
} from "@dechasaejara/react";
import type { Locale } from "@/lib/i18n";

export type OrganizationKpiMetric = {
  id: string;
  label: string;
  value: ReactNode;
  caption: string;
  tone: KpiWidgetTone;
  icon?: ReactNode;
};

export function OrganizationKpiRow({
  locale,
  metrics,
}: {
  locale: Locale;
  metrics: OrganizationKpiMetric[];
}) {
  if (metrics.length === 0) return null;

  return (
    <KpiWidgetGrid>
      {metrics.map((metric) => (
        <KpiWidget
          key={metric.id}
          label={metric.label}
          value={
            typeof metric.value === "number"
              ? new Intl.NumberFormat(locale).format(metric.value)
              : metric.value
          }
          change={metric.caption}
          tone={metric.tone}
          icon={metric.icon}
        />
      ))}
    </KpiWidgetGrid>
  );
}
