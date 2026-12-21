import { Surface } from "@/components/ui/Card";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

export function DashboardDateChip({ locale }: { locale: Locale }) {
  const now = new Date();
  return (
    <Surface className="dashboard-date-chip" aria-live="polite">
      <p className="dashboard-date-chip-day">{formatDate(now.toISOString(), locale)}</p>
      <p className="dashboard-date-chip-time">
        {now.toLocaleTimeString(locale === "am" ? "am-ET" : "en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>
    </Surface>
  );
}
