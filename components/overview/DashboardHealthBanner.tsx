import { DashboardSection } from "@/components/overview/DashboardSection";
import { Surface } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DashboardHealthItem } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DashboardHealthBanner({
  locale,
  healthStatus,
  healthItems,
  generatedAt,
}: {
  locale: Locale;
  healthStatus?: string;
  healthItems: DashboardHealthItem[];
  generatedAt?: string;
}) {
  if (!healthStatus && healthItems.length === 0 && !generatedAt) return null;

  return (
    <Surface>
      <div className="dashboard-health-layout">
        <div>
          <DashboardSection
            title={t(locale, "overview.healthTitle")}
            description={t(locale, "overview.healthDescription")}
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {healthStatus ? (
              <StatusBadge status={healthStatus} locale={locale} />
            ) : (
              <span className="ui-section-desc">—</span>
            )}
          </div>
          {generatedAt ? (
            <p className="ui-section-desc mt-2">
              {t(locale, "overview.asOf", { when: formatDate(generatedAt, locale) })}
            </p>
          ) : null}
        </div>

        {healthItems.length > 0 ? (
          <div className="dashboard-health-services">
            <p className="ui-section-eyebrow">{t(locale, "overview.services")}</p>
            <ul className="dashboard-services">
              {healthItems.map((item) => (
                <li key={item.name}>
                  <span className="dashboard-service-name">{item.name}</span>
                  <StatusBadge status={item.status} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Surface>
  );
}
