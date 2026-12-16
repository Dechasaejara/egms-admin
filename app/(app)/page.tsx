import { Suspense } from "react";
import { OverviewDashboardSkeleton } from "@/components/overview/OverviewDashboardSkeleton";
import { OverviewDashboardSafe } from "@/components/overview/OverviewDashboardSafe";
import { OverviewStampDashboard } from "@/components/overview/OverviewStampDashboard";
import { CardSkeleton } from "@/components/ui/QueryState";
import { displayName } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatDate, formatWeekday } from "@/lib/format";
import { t } from "@/lib/i18n";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    stampsDomain?: string;
    stampsStatus?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(true),
  ]);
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
      <div className="mt-6">
        <Suspense fallback={<CardSkeleton />}>
          <OverviewStampDashboard locale={locale} searchParams={params} />
        </Suspense>
      </div>
    </>
  );
}
