import { DashboardSection } from "@/components/overview/DashboardSection";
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
    <section className="card dashboard-lome-status ui-surface-pad">
      <DashboardSection
        title={t(locale, "overview.systemStatusTitle")}
        description={t(locale, "overview.healthDescription")}
      />
      {healthStatus ? (
        <div className="mt-3">
          <StatusBadge status={healthStatus} locale={locale} />
        </div>
      ) : null}
      {healthItems.length > 0 ? (
        <ul className="dashboard-lome-status-list mt-4">
          {healthItems.map((item) => (
            <li key={item.name}>
              <span className="dashboard-lome-status-dot" data-status={item.status} aria-hidden />
              <span className="dashboard-lome-status-name">{item.name}</span>
              <StatusBadge status={item.status} locale={locale} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
