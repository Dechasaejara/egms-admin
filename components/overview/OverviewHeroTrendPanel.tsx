import { DashboardHeroTrendChart } from "@/components/overview/DashboardHeroTrendChart";
import { loadOverviewHeroTrend } from "@/lib/overview-analytics";
import type { Locale } from "@/lib/i18n";

export async function OverviewHeroTrendPanel({ locale }: { locale: Locale }) {
  const trend = await loadOverviewHeroTrend();
  if (!trend) return null;
  return <DashboardHeroTrendChart locale={locale} trend={trend} />;
}
