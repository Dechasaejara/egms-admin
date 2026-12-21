import { Suspense } from "react";
import { WorkspacePage } from "@dechasaejara/react";
import { OverviewDashboardSafe } from "@/features/overview/OverviewDashboardSafe";
import { OverviewDashboardSkeleton } from "@/features/overview/OverviewDashboardSkeleton";
import { OverviewStampDashboard } from "@/features/overview/stamp/OverviewStampDashboard";
import { PageColFull, PageGrid } from "@/components/ui/LayoutGrid";
import { CardSkeleton } from "@/components/ui/QueryState";
import { displayName } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { formatDate, formatWeekday } from "@/lib/format";
import { t } from "@/lib/i18n";

export type OverviewSearchParams = {
  organizationId?: string;
  stampsDomain?: string;
  stampsStatus?: string;
};

export async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<OverviewSearchParams>;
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
      <PageGrid gap="lg">
        <PageColFull>
          <Suspense fallback={<OverviewDashboardSkeleton />}>
            <OverviewDashboardSafe locale={locale} user={user} />
          </Suspense>
        </PageColFull>
        <PageColFull>
          <Suspense fallback={<CardSkeleton />}>
            <OverviewStampDashboard locale={locale} searchParams={params} />
          </Suspense>
        </PageColFull>
      </PageGrid>
    </WorkspacePage>
  );
}
