import "server-only";

import type { AuthUser, SuspiciousReport } from "@/lib/api/types";
import { getSuspiciousReportForFeature } from "@/features/compliance/api";
import { UpdateSuspiciousReportForm } from "@/features/compliance/forms/UpdateSuspiciousReportForm";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";

async function loadReportDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<SuspiciousReport>> {
  if (!canReadCompliance(actor)) return { kind: "forbidden" };

  const report = await queryRecord((token) =>
    getSuspiciousReportForFeature(token, id),
  );
  if (!report.ok) return { kind: "error", error: report.error };
  return { kind: "ok", data: report.data };
}

export async function ReportDetailPage({
  locale,
  actor,
  reportId,
}: {
  locale: Locale;
  actor: AuthUser;
  reportId: string;
}) {
  const model = await loadReportDetailModel(actor, reportId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const item = model.data;
  const canInspect = canInspectCompliance(actor);

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.publicReference ?? t(locale, "verification.reports")}
        status={item.status}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.status")}
                  value={<StatusBadge status={item.status} locale={locale} />}
                />
                <DetailField
                  label={t(locale, "verification.publicReference")}
                  value={item.publicReference}
                  mono
                />
                <DetailField
                  label={t(locale, "verification.identifier")}
                  value={item.identifier}
                  mono
                />
                <DetailField label={t(locale, "common.reason")} value={item.reason} />
                <DetailField
                  label={t(locale, "common.description")}
                  value={item.description}
                />
                <DetailField
                  label={t(locale, "common.created")}
                  value={formatDate(item.createdAt, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            {canInspect ? (
              <DetailPanel title={t(locale, "verification.updateStatus")}>
                <UpdateSuspiciousReportForm
                  locale={locale}
                  reportId={reportId}
                  status={item.status}
                />
              </DetailPanel>
            ) : null}
          </>
        }
      />
    </>
  );
}
