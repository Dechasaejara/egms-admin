import { Suspense } from "react";
import { Stack, WorkspacePage } from "@dechasaejara/react";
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
    <WorkspacePage
      eyebrow={t(locale, "overview.title")}
      title={t(locale, "overview.greeting", { name })}
      description={`${t(locale, "overview.description")} · ${today} · ${weekday}`}
    >
      <Stack gap="lg">
        <Suspense fallback={<OverviewDashboardSkeleton />}>
          <OverviewDashboardSafe locale={locale} user={user} />
        </Suspense>
        <Suspense fallback={<CardSkeleton />}>
          <OverviewStampDashboard locale={locale} searchParams={params} />
        </Suspense>
      </Stack>
    </WorkspacePage>
  );
}
