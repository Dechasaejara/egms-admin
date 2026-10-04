import { DashboardSection } from "@/components/overview/DashboardSection";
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
    <section className="card dashboard-section-card p-5 sm:p-6">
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
              <span className="text-sm text-ink-soft">—</span>
            )}
          </div>
          {generatedAt ? (
            <p className="mt-2 text-sm text-ink-soft">
              {t(locale, "overview.asOf", { when: formatDate(generatedAt, locale) })}
            </p>
          ) : null}
        </div>

        {healthItems.length > 0 ? (
          <div className="dashboard-health-services">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {t(locale, "overview.services")}
            </p>
            <ul className="dashboard-services">
              {healthItems.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <StatusBadge status={item.status} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
