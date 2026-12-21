import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { getVerificationAnalyticsForFeature } from "@/features/verification/api";
import { parseVerificationScanDetailQuery } from "@/features/verification/schemas";
import { ScanLocationsMap } from "@/features/verification/components/ScanLocationsMap";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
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
} from "@/lib/verification-analytics-normalize";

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
  const listHref = `/verification/analytics?days=${days}`;
  const title =
    point.identifier ??
    point.id.slice(0, 12) ??
    t(locale, "verification.scanDetail");

  return (
    <>
      <PageHeader
        locale={locale}
        title={title}
        description={t(locale, "verification.scanDetailDescription")}
        meta={
          <Link href={listHref} className="page-crumb-link">
            {t(locale, "verification.backToAnalytics")}
          </Link>
        }
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "verification.scannedAt")}
                  value={
                    point.scannedAt
                      ? formatDateTime(point.scannedAt, locale)
                      : undefined
                  }
                />
                <DetailField
                  label={t(locale, "verification.channel")}
                  value={point.channel}
                />
                <DetailField
                  label={t(locale, "verification.result")}
                  value={point.result}
                />
                <DetailField
                  label={t(locale, "verification.identifier")}
                  value={point.identifier}
                  mono
                />
                <DetailField
                  label={t(locale, "verification.deviceId")}
                  value={point.deviceId}
                  mono
                />
                <DetailField
                  label={t(locale, "ops.latitude")}
                  value={
                    point.latitude != null ? String(point.latitude) : undefined
                  }
                  mono
                />
                <DetailField
                  label={t(locale, "ops.longitude")}
                  value={
                    point.longitude != null ? String(point.longitude) : undefined
                  }
                  mono
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel title={t(locale, "verification.scanMap")}>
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
