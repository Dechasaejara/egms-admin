import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { canReadReports } from "@/lib/auth/permissions";
import { getReportJobForFeature } from "@/features/reports/api";
import { ReportJobPoller } from "@/features/reports/components/ReportJobPoller";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import type { ReportJob } from "@/lib/api/types";

async function loadReportJobModel(
  actor: AuthUser,
  jobId: string,
): Promise<FeatureResult<ReportJob>> {
  if (!canReadReports(actor)) return { kind: "forbidden" };
  const job = await queryRecord((token) => getReportJobForFeature(token, jobId));
  if (!job.ok) return { kind: "error", error: job.error };
  return { kind: "ok", data: job.data };
}

export async function ReportJobDetailPage({
  locale,
  actor,
  jobId,
}: {
  locale: Locale;
  actor: AuthUser;
  jobId: string;
}) {
  const model = await loadReportJobModel(actor, jobId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const data = model.data;
  const status = (data.status ?? "QUEUED").toUpperCase();
  const downloadPath = `/reports/jobs/${encodeURIComponent(jobId)}/download`;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reports.jobTitle")}
        description={data.reportCode ?? data.jobCode ?? jobId}
      />
      <DetailLayout
        main={
          <DetailPanel title={t(locale, "common.details")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.status")}
                value={<StatusBadge status={status} locale={locale} />}
              />
              <DetailField
                label={t(locale, "common.created")}
                value={data.createdAt ? formatDate(data.createdAt, locale) : "—"}
              />
              {data.completedAt ? (
                <DetailField
                  label={t(locale, "reports.completedAt")}
                  value={formatDate(data.completedAt, locale)}
                />
              ) : null}
              {data.expiresAt ? (
                <DetailField
                  label={t(locale, "reports.expiresAt")}
                  value={formatDate(data.expiresAt, locale)}
                />
              ) : null}
              {data.format ? (
                <DetailField
                  label={t(locale, "reports.format")}
                  value={data.format.toUpperCase()}
                />
              ) : null}
              {data.error ? (
                <DetailField label={t(locale, "reports.error")} value={data.error} />
              ) : null}
            </DetailFieldGrid>
          </DetailPanel>
        }
        aside={
          <LifecycleAside locale={locale} title={t(locale, "reports.download")}>
            <ReportJobPoller
              locale={locale}
              initialStatus={status}
              reportCode={data.reportCode ?? data.jobCode}
              createdAt={data.createdAt}
              expiresAt={data.expiresAt}
              downloadPath={downloadPath}
            />
          </LifecycleAside>
        }
      />
    </>
  );
}
