import { DashboardSystemStatusCard } from "@/components/overview/DashboardSystemStatusCard";
import { mergeGatewayHealth } from "@/lib/admin-dashboard";
import { getHealth } from "@/lib/api/health";
import type { DashboardModel } from "@/lib/dashboard";
import { queryPublic } from "@/lib/query";
import type { Locale } from "@/lib/i18n";

export async function OverviewGatewayHealthPanel({
  locale,
  model,
}: {
  locale: Locale;
  model: DashboardModel;
}) {
  const health = await queryPublic(() => getHealth());
  const merged = mergeGatewayHealth(
    model,
    health.ok ? health.data : undefined,
  );
  return (
    <DashboardSystemStatusCard
      locale={locale}
      healthStatus={merged.healthStatus}
      healthItems={merged.healthItems}
    />
  );
}
