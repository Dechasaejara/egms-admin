import { Suspense } from "react";
import { OverviewDashboardSkeleton } from "@/components/overview/OverviewDashboardSkeleton";
import { OverviewDashboardSafe } from "@/components/overview/OverviewDashboardSafe";
import { displayName } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatDate, formatWeekday } from "@/lib/format";
import { t } from "@/lib/i18n";

export default async function OverviewPage() {
  const { locale, session } = await loadPageBootstrap(true);
  const { user } = session;
  const name = displayName(user);
  const now = new Date();
  const today = formatDate(now.toISOString(), locale);
  const weekday = formatWeekday(now, locale);

  return (
    <>
      <header className="overview-hero">
        <h1 className="overview-hero-title">{t(locale, "overview.greeting", { name })}</h1>
        <p className="overview-hero-desc">{t(locale, "overview.description")}</p>
        <p className="overview-hero-date">
          {today}
          <span aria-hidden> · </span>
          {weekday}
        </p>
      </header>
      <Suspense fallback={<OverviewDashboardSkeleton />}>
        <OverviewDashboardSafe locale={locale} user={user} />
      </Suspense>
    </>
  );
}
