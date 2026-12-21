import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  getScanAnalyticsVolume,
  getVerificationAnalytics,
} from "@/lib/api/verification-admin";
import { ButtonLink } from "@/components/ui/Button";
import {
  DetailField,
  DetailFieldGrid,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  ScanChannelChart,
  ScanVolumeChart,
} from "@/components/verification/ScanAnalyticsCharts";
import { ScanLocationsMap } from "@/components/verification/ScanLocationsMap";
import { canReadVerificationAnalytics } from "@/lib/auth/permissions";
import { formatDate, formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import {
  normalizeScanVolume,
  normalizeVerificationAnalytics,
  parseAnalyticsDays,
} from "@/lib/verification-analytics-normalize";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const DAY_OPTIONS = [7, 30, 90] as const;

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

  const days = parseAnalyticsDays(params.days);
  const [analyticsResult, volumeResult] = await Promise.all([
    queryRecord((token) => getVerificationAnalytics(token, days)),
    query((token) => getScanAnalyticsVolume(token, { days })),
  ]);

  if (!analyticsResult.ok) {
    return <PageFailure locale={locale} error={analyticsResult.error} />;
  }

  const data = normalizeVerificationAnalytics(analyticsResult.data, days);
  const volume = volumeResult.ok
    ? normalizeScanVolume(volumeResult.data, { days })
    : null;

  const recentRows = data.recentPoints.slice(0, 100);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "verification.analytics")}
        description={t(locale, "verification.analyticsDescription")}
        meta={
          <nav className="flex flex-wrap items-center gap-2" aria-label={t(locale, "verification.days")}>
            <span className="text-sm text-ink-soft">
              {t(locale, "verification.days")}:
            </span>
            {DAY_OPTIONS.map((option) => (
              <ButtonLink
                key={option}
                href={`/verification/analytics?days=${option}`}
                variant={option === days ? "primary" : "ghost"}
                size="sm"
                aria-current={option === days ? "page" : undefined}
              >
                {option}
              </ButtonLink>
            ))}
          </nav>
        }
      />

      <PageListShell>
        <DetailPanel title={t(locale, "verification.scanDetection")}>
          <DetailFieldGrid>
            <DetailField
              label={t(locale, "verification.totalScans")}
              value={formatQty(data.totalScans, locale)}
            />
            <DetailField
              label={t(locale, "verification.uniqueUids")}
              value={formatQty(data.uniqueUids, locale)}
            />
            <DetailField
              label={t(locale, "verification.suspiciousCount")}
              value={formatQty(data.suspiciousCount, locale)}
            />
            <DetailField
              label={t(locale, "verification.citizenReportCount")}
              value={formatQty(data.citizenReportCount, locale)}
            />
          </DetailFieldGrid>
        </DetailPanel>

        <DetailPanel title={t(locale, "verification.channels")}>
          <ScanChannelChart locale={locale} rows={data.channels} />
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false }}
            exportFilename="egms-verification-channels"
            columns={[t(locale, "verification.channel"), t(locale, "verification.count")]}
            rowIds={data.channels.map((row) => row.channel)}
            rows={data.channels.map((row) => [
              row.channel,
              formatQty(row.count, locale),
            ])}
            empty={t(locale, "verification.emptyChannels")}
          />
        </DetailPanel>

        <DetailPanel title={t(locale, "verification.volume")}>
          {volume ? (
            <ScanVolumeChart locale={locale} volume={volume} />
          ) : (
            <p className="text-sm text-ink-soft">
              {volumeResult.ok
                ? t(locale, "verification.emptyVolume")
                : volumeResult.error.message}
            </p>
          )}
        </DetailPanel>

        <DetailPanel title={t(locale, "verification.scanMap")}>
          <ScanLocationsMap
            locale={locale}
            points={data.recentPoints}
            days={days}
            height={360}
          />
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false }}
            exportFilename="egms-verification-recent-scans"
            viewHref={`/verification/analytics/scans/{id}?days=${days}`}
            mobilePrimaryColumnId="column-3"
            columns={[
              t(locale, "verification.scannedAt"),
              t(locale, "verification.channel"),
              t(locale, "verification.result"),
              t(locale, "verification.identifier"),
              t(locale, "ops.latitude"),
              t(locale, "ops.longitude"),
            ]}
            rowIds={recentRows.map((row) => row.id)}
            rows={recentRows.map((row) => [
              row.scannedAt ? formatDate(row.scannedAt, locale) : "—",
              row.channel ?? "—",
              row.result ?? "—",
              row.identifier ?? "—",
              row.latitude != null ? String(row.latitude) : "—",
              row.longitude != null ? String(row.longitude) : "—",
            ])}
            empty={t(locale, "verification.emptyMap")}
          />
        </DetailPanel>
      </PageListShell>
    </>
  );
}
