import Link from "next/link";
import { notFound } from "next/navigation";
import { getVerificationAnalytics } from "@/lib/api/verification-admin";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { ScanLocationsMap } from "@/components/verification/ScanLocationsMap";
import { canReadVerificationAnalytics } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import {
  findScanPoint,
  normalizeVerificationAnalytics,
  parseAnalyticsDays,
} from "@/lib/verification-analytics-normalize";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function VerificationScanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ scanId: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const [{ scanId }, query, { locale, session }] = await Promise.all([
    params,
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadVerificationAnalytics(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const days = parseAnalyticsDays(query.days);
  const analytics = await queryRecord((token) =>
    getVerificationAnalytics(token, days),
  );
  if (!analytics.ok) {
    return <PageFailure locale={locale} error={analytics.error} />;
  }

  const data = normalizeVerificationAnalytics(analytics.data, days);
  const point = findScanPoint(data.recentPoints, scanId);
  if (!point) {
    notFound();
  }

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
