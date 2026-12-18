import { NavIcon } from "@/components/layout/NavIcon";
import { DashboardSection } from "@/components/overview/DashboardSection";
import { Surface } from "@/components/ui/Card";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import { dashboardOutcomeLabel } from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DashboardActivityTimeline({
  locale,
  extras,
}: {
  locale: Locale;
  extras: AdminDashboardExtras;
}) {
  const audit = extras.auditEvents;
  const items: Array<{ key: string; label: string; value: string; icon: string }> = [];

  if (typeof extras.activeSessions === "number") {
    items.push({
      key: "sessions",
      label: t(locale, "overview.activeSessions"),
      value: formatQty(extras.activeSessions, locale),
      icon: "users",
    });
  }

  if (audit && typeof audit.total === "number") {
    items.push({
      key: "audit-total",
      label: t(locale, "overview.audit24h"),
      value: formatQty(audit.total, locale),
      icon: "audit",
    });
  }

  if (audit) {
    for (const [key, raw] of Object.entries(audit)) {
      if (key === "total" || typeof raw !== "number") continue;
      items.push({
        key,
        label: dashboardOutcomeLabel(locale, key),
        value: formatQty(raw, locale),
        icon: "overview",
      });
    }
  }

  if (items.length === 0) return null;

  return (
    <Surface className="dashboard-lome-activity">
      <DashboardSection
        title={t(locale, "overview.recentActivityTitle")}
        description={t(locale, "overview.recentActivityDesc")}
      />
      <ul className="dashboard-lome-activity-list mt-4">
        {items.slice(0, 6).map((item) => (
          <li key={item.key} className="dashboard-lome-activity-item">
            <span className="icon-tile dashboard-lome-activity-icon" aria-hidden>
              <NavIcon name={item.icon} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="ui-section-title text-base">{item.label}</p>
              <p className="ui-section-desc">{item.value}</p>
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}
