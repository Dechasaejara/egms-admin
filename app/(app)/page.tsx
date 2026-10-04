import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DashboardSkeleton } from "@/components/ui/QueryState";
import {
  OverviewDashboard,
  overviewDescriptionKey,
  overviewTitleKey,
} from "@/components/overview/OverviewPanels";
import { dashboardPersona } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OverviewPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const persona = dashboardPersona(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, overviewTitleKey(persona))}
        description={t(locale, overviewDescriptionKey(persona))}
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <OverviewDashboard locale={locale} />
      </Suspense>
    </>
  );
}
