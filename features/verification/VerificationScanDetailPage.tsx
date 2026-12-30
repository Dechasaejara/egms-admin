import "server-only";

import Link from "next/link";

import { notFound } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { getVerificationAnalyticsForFeature } from "@/features/verification/api";
import { parseVerificationScanDetailQuery } from "@/features/verification/schemas";
import { ScanLocationsMap } from "@/features/verification/components/ScanLocationsMap";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { canReadVerificationAnalytics } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import {
  findScanPoint,
  normalizeVerificationAnalytics,
  type NormalizedVerificationAnalytics,
  type VerificationScanPoint,
} from "@/features/verification/verification-analytics-normalize";

type VerificationScanDetailModel = {
  days: number;
  data: NormalizedVerificationAnalytics;
  point: VerificationScanPoint;
};

async function loadVerificationScanDetailModel(
  actor: AuthUser,
  scanId: string,
  days: number,
): Promise<FeatureResult<VerificationScanDetailModel>> {
  if (!canReadVerificationAnalytics(actor)) return { kind: "forbidden" };

  const analytics = await queryRecord((token) =>
    getVerificationAnalyticsForFeature(token, { days }),
  );
  if (!analytics.ok) return { kind: "error", error: analytics.error };

  const data = normalizeVerificationAnalytics(analytics.data, days);
  const point = findScanPoint(data.recentPoints, scanId);
  if (!point) notFound();

  return { kind: "ok", data: { days, data, point } };
}

export async function VerificationScanDetailPage({
  locale,
  actor,
  scanId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  scanId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const daysParam = Array.isArray(params.days) ? params.days[0] : params.days;
  const query = parseVerificationScanDetailQuery({ scanId, days: daysParam });
  const model = await loadVerificationScanDetailModel(
    actor,
    query.scanId,
    query.days,
  );
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { days, data, point } = model.data;
  const backHref = `/verification/analytics?days=${days}`;
  const title =
    point.identifier ??
    point.id.slice(0, 12) ??
    t(locale, "verification.scanDetail");
  const entityCode = point.id.slice(0, 8);
  const scannedAtLabel = point.scannedAt
    ? formatDateTime(point.scannedAt, locale)
    : undefined;

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={backHref}
        parentLabel={t(locale, "nav.scanAnalytics")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="pin"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "verification.scanDetailDescription")}
        meta={[
          {
            id: "scanned",
            label: t(locale, "verification.scannedAt"),
            value: scannedAtLabel,
            icon: "calendar",
          },
          {
            id: "channel",
            label: t(locale, "verification.channel"),
            value: point.channel,
            icon: "facility",
          },
          {
            id: "result",
            label: t(locale, "verification.result"),
            value: point.result,
            icon: "check",
          },
          {
            id: "device",
            label: t(locale, "verification.deviceId"),
            value: point.deviceId,
            icon: "record",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "result",
            label: t(locale, "verification.result"),
            value: point.result ?? "—",
            tone: "primary",
            icon: "check",
            tabId: "scan-overview",
          },
          {
            id: "channel",
            label: t(locale, "verification.channel"),
            value: point.channel ?? "—",
            tone: "blue",
            icon: "facility",
            tabId: "scan-overview",
          },
          {
            id: "window",
            label: t(locale, "verification.days"),
            value: String(days),
            tone: "gold",
            icon: "calendar",
            tabId: "scan-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="scan-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, "verification.scanDetail")}
                description={t(locale, "verification.scanDetailDescription")}
                icon="pin"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="calendar"
                    label={t(locale, "verification.scannedAt")}
                    value={scannedAtLabel}
                  />
                  <DetailField
                    icon="facility"
                    label={t(locale, "verification.channel")}
                    value={point.channel}
                  />
                  <DetailField
                    icon="check"
                    label={t(locale, "verification.result")}
                    value={point.result}
                  />
                  <DetailField
                    icon="stamp"
                    label={t(locale, "verification.identifier")}
                    value={point.identifier}
                    mono
                  />
                  <DetailField
                    icon="record"
                    label={t(locale, "verification.deviceId")}
                    value={point.deviceId}
                    mono
                  />
                  <DetailField
                    icon="pin"
                    label={t(locale, "ops.latitude")}
                    value={
                      point.latitude != null ? String(point.latitude) : undefined
                    }
                    mono
                  />
                  <DetailField
                    icon="pin"
                    label={t(locale, "ops.longitude")}
                    value={
                      point.longitude != null ? String(point.longitude) : undefined
                    }
                    mono
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            <DetailPanel
              id="scan-map"
              title={t(locale, "verification.scanMap")}
              tabLabel={t(locale, "verification.scanMap")}
              tabIcon="pin"
            >
              <ScanLocationsMap
                locale={locale}
                points={data.recentPoints}
                days={days}
                focusId={point.id}
                linkToDetail={false}
                height={420}
              />
            </DetailPanel>
          </>
        }
      />
    </>
  );
}