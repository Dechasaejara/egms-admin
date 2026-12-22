import { DashboardHeroTrendChart } from "@/features/overview/DashboardHeroTrendChart";
import { loadOverviewHeroTrend } from "@/features/overview/overview-analytics";
import type { Locale } from "@/lib/i18n";

export async function OverviewHeroTrendPanel({ locale }: { locale: Locale }) {
  const trend = await loadOverviewHeroTrend();
  if (!trend) return null;
  return <DashboardHeroTrendChart locale={locale} trend={trend} />;
}
