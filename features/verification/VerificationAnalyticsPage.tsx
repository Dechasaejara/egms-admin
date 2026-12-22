import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  getScanAnalyticsVolumeForFeature,
  getVerificationAnalyticsForFeature,
} from "@/features/verification/api";
import {
  parseVerificationAnalyticsUrlQuery,
  VERIFICATION_ANALYTICS_DAY_OPTIONS,
  VERIFICATION_ANALYTICS_RECENT_ROW_LIMIT,
} from "@/features/verification/schemas";
import {
  ScanChannelChart,
  ScanVolumeChart,
} from "@/features/verification/components/ScanAnalyticsCharts";
import { ScanLocationsMap } from "@/features/verification/components/ScanLocationsMap";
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
import { canReadVerificationAnalytics } from "@/lib/auth/permissions";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord, type FeatureResult, type QueryResult } from "@/lib/query";
import {
  normalizeScanVolume,
  normalizeVerificationAnalytics,
  type NormalizedScanVolume,
  type NormalizedVerificationAnalytics,
} from "@/features/verification/verification-analytics-normalize";

type VerificationAnalyticsModel = {
  days: number;
  data: NormalizedVerificationAnalytics;
  volume: NormalizedScanVolume | null;
  volumeResult: QueryResult<unknown>;
};

async function loadVerificationAnalyticsModel(
  actor: AuthUser,
  days: number,
): Promise<FeatureResult<VerificationAnalyticsModel>> {
  if (!canReadVerificationAnalytics(actor)) return { kind: "forbidden" };

  const [analyticsResult, volumeResult] = await Promise.all([
    queryRecord((token) => getVerificationAnalyticsForFeature(token, { days })),
    query((token) => getScanAnalyticsVolumeForFeature(token, { days })),
  ]);

  if (!analyticsResult.ok) {
    return { kind: "error", error: analyticsResult.error };
  }

  return {
    kind: "ok",
    data: {
      days,
      data: normalizeVerificationAnalytics(analyticsResult.data, days),
      volume: volumeResult.ok
        ? normalizeScanVolume(volumeResult.data, { days })
        : null,
      volumeResult,
    },
  };
}

export async function VerificationAnalyticsPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const { days } = parseVerificationAnalyticsUrlQuery(params);
  const model = await loadVerificationAnalyticsModel(actor, days);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { data, volume, volumeResult } = model.data;
  const recentRows = data.recentPoints.slice(
    0,
    VERIFICATION_ANALYTICS_RECENT_ROW_LIMIT,
  );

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
            {VERIFICATION_ANALYTICS_DAY_OPTIONS.map((option) => (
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
            features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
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
            features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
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
