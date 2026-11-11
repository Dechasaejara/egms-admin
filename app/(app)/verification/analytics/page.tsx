import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { getVerificationAnalytics } from "@/lib/api/verification-admin";
import {
  DetailField,
  DetailFieldGrid,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadVerificationAnalytics } from "@/lib/auth/permissions";
import { formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function VerificationAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadVerificationAnalytics(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { days: daysParam } = params;
  const days = daysParam ? Number(daysParam) : 7;
  const analytics = await queryRecord((token) => getVerificationAnalytics(token, days));
  if (!analytics.ok) {
    return <PageFailure locale={locale} error={analytics.error} />;
  }

  const data = analytics.data;
  const channels = data.channels ?? {};
  const channelRows = Object.entries(channels);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "verification.analytics")}
        description={t(locale, "verification.analyticsDescription")}
        meta={
          <span>
            {t(locale, "verification.days")}: {days}
          </span>
        }
      />

      <PageListShell>
        <DetailPanel title={t(locale, "verification.scanDetection")}>
          <DetailFieldGrid>
            <DetailField
              label={t(locale, "verification.totalScans")}
              value={formatQty(data.scanCount, locale)}
            />
            <DetailField
              label={t(locale, "verification.totalReports")}
              value={formatQty(data.reportCount, locale)}
            />
          </DetailFieldGrid>
        </DetailPanel>

        <DetailPanel title={t(locale, "verification.channels")}>
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, filters: false }}
            exportFilename="egms-verification-channels"
            columns={[t(locale, "verification.channel"), t(locale, "verification.count")]}
            rowIds={channelRows.map(([channel]) => channel)}
            rows={channelRows.map(([channel, count]) => [channel, formatQty(count as number, locale)])}
            empty={t(locale, "verification.emptyChannels")}
          />
        </DetailPanel>
      </PageListShell>
    </>
  );
}
