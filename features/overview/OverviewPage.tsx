import { Suspense } from "react";
import { Stack, WorkspacePage } from "@dechasaejara/react";
import { OverviewDashboard } from "@/features/overview/OverviewPanels";
import { OverviewStampDashboard } from "@/features/overview/stamp/OverviewStampDashboard";
import { PageColFull, PageGrid } from "@/components/ui/LayoutGrid";
import { CardSkeleton, MetricsSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { parseOverviewUrlQuery } from "@/features/overview/schemas";
import type { AuthUser } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { rethrowIfNext } from "@/lib/query";
import { formatDate, formatWeekday } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";


function OverviewDashboardSkeleton() {
  return (
    <Stack gap="lg" aria-busy="true" aria-live="polite">
      <CardSkeleton />
      <MetricsSkeleton />
      <div className="mehbub-dashboard-charts">
        <div className="mehbub-panel-grow">
          <CardSkeleton />
        </div>
        <div className="mehbub-panel-side">
          <CardSkeleton />
        </div>
      </div>
      <CardSkeleton />
    </Stack>
  );
}

async function OverviewDashboardSafe({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  try {
    return await OverviewDashboard({ locale, user });
  } catch (error) {
    rethrowIfNext(error);
    return <SectionFailure locale={locale} message={t(locale, "error.unavailable")} />;
  }
}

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
  const [rawParams, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(true),
  ]);
  const params = parseOverviewUrlQuery(rawParams);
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
            <OverviewStampDashboard
              locale={locale}
              searchParams={{
                organizationId: params.organizationId,
                stampsDomain: params.stampsDomain,
                stampsStatus: params.stampsStatus,
              }}
            />
          </Suspense>
        </PageColFull>
      </PageGrid>
    </WorkspacePage>
  );
}
