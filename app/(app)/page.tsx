import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/ui/QueryState";
import {
  OverviewDashboard,
  overviewDescriptionKey,
} from "@/components/overview/OverviewPanels";
import { dashboardPersona, displayName } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function OverviewPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const persona = dashboardPersona(user);
  const name = displayName(user);
  const now = new Date();
  const today = formatDate(now.toISOString(), locale);
  const weekday = now.toLocaleDateString(locale === "am" ? "am-ET" : "en-GB", {
    weekday: "long",
  });

  return (
    <>
      <header className="overview-hero">
        <h1 className="overview-hero-title">{t(locale, "overview.greeting", { name })}</h1>
        <p className="overview-hero-desc">{t(locale, overviewDescriptionKey(persona))}</p>
        <p className="overview-hero-date">
          {today}
          <span aria-hidden> · </span>
          {weekday}
        </p>
      </header>
      <Suspense fallback={<DashboardSkeleton />}>
        <OverviewDashboard locale={locale} />
      </Suspense>
    </>
  );
}
