import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DashboardSkeleton } from "@/components/ui/QueryState";
import { OverviewDashboard } from "@/components/overview/OverviewPanels";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OverviewPage() {
  const locale = await getLocale();
  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "overview.title")}
        description={t(locale, "overview.description")}
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <OverviewDashboard locale={locale} />
      </Suspense>
    </div>
  );
}
