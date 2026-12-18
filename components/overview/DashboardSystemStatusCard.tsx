import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@dechasaejara/react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DashboardHealthItem } from "@/lib/dashboard";
import { t, type Locale } from "@/lib/i18n";

export function DashboardSystemStatusCard({
  locale,
  healthStatus,
  healthItems,
}: {
  locale: Locale;
  healthStatus?: string;
  healthItems: DashboardHealthItem[];
}) {
  if (!healthStatus && healthItems.length === 0) return null;

  return (
    <Card variant="outlined" padding="md">
      <CardHeader>
        <CardTitle>{t(locale, "overview.systemStatusTitle")}</CardTitle>
        <CardDescription>{t(locale, "overview.healthDescription")}</CardDescription>
      </CardHeader>
      {healthStatus ? (
        <div>
          <StatusBadge status={healthStatus} locale={locale} />
        </div>
      ) : null}
      {healthItems.length > 0 ? (
        <ul className="egms-dashboard-status-list">
          {healthItems.map((item) => (
            <li key={item.name}>
              <span className="egms-dashboard-status-dot" data-status={item.status} aria-hidden />
              <span className="egms-dashboard-status-name">{item.name}</span>
              <StatusBadge status={item.status} locale={locale} />
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
