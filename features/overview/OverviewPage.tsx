import { Suspense } from "react";
import { Stack } from "@dechasaejara/react";
import { OverviewDashboard } from "@/features/overview/OverviewPanels";
import { OverviewStampDashboard } from "@/features/overview/stamp/OverviewStampDashboard";
import { PageColFull, PageGrid } from "@/components/ui/LayoutGrid";
import { ButtonLink } from "@/components/ui/Button";
import { CardSkeleton, MetricsSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { parseOverviewUrlQuery } from "@/features/overview/schemas";
import type { AuthUser } from "@/lib/api/types";
import { canManageStamps, displayName } from "@/lib/auth/permissions";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { rethrowIfNext } from "@/lib/query";
import { formatDate, formatWeekday } from "@/lib/format";
import { stampOrdersListPath } from "@/lib/stamp-nav";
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
  const canCreateStampOrder = canManageStamps(user);

  return (
    <div className="egms-overview-page">
      <header className="egms-overview-head">
        <div className="egms-overview-head-copy">
          <h1 className="egms-overview-title">
            {t(locale, "overview.commandCenterTitle")}
          </h1>
          <p className="egms-overview-subtitle">
            {t(locale, "overview.commandCenterSubtitle", {
              date: today,
              weekday,
            })}
          </p>
          <p className="egms-overview-subtitle">
            {t(locale, "overview.greeting", { name })}
          </p>
        </div>
        <div className="egms-overview-head-meta">
          <span className="egms-overview-chip">{today}</span>
          {canCreateStampOrder ? (
            <ButtonLink href={stampOrdersListPath()} variant="primary" size="sm">
              {t(locale, "overview.newStampOrder")}
            </ButtonLink>
          ) : null}
        </div>
      </header>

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
    </div>
  );
}
