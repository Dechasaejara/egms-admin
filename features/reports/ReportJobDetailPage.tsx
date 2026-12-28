import "server-only";

import Link from "next/link";

import type { AuthUser } from "@/lib/api/types";
import { canReadReports } from "@/lib/auth/permissions";
import { getReportJobForFeature } from "@/features/reports/api";
import { ReportJobPoller } from "@/features/reports/components/ReportJobPoller";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, titleCase } from "@/lib/format";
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
  const subtitle = data.reportCode ?? data.jobCode ?? jobId;
  const entityCode = jobId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/reports"
        parentLabel={t(locale, "reports.title")}
        currentLabel={t(locale, "reports.jobTitle")}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="report"
        ariaLabel={t(locale, "common.entitySummary")}
        title={t(locale, "reports.jobTitle")}
        subtitle={subtitle}
        status={data.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: subtitle,
            icon: "record",
            mono: true,
          },
          {
            id: "format",
            label: t(locale, "reports.format"),
            value: data.format ? data.format.toUpperCase() : undefined,
            icon: "record",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: data.createdAt ? formatDate(data.createdAt, locale) : undefined,
            icon: "calendar",
          },
          {
            id: "completed",
            label: t(locale, "reports.completedAt"),
            value: data.completedAt ? formatDate(data.completedAt, locale) : undefined,
            icon: "calendar",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "status",
            label: t(locale, "common.status"),
            value: titleCase(status),
            tone: "primary",
            icon: "shield",
            tabId: "report-job-overview",
          },
          {
            id: "format",
            label: t(locale, "reports.format"),
            value: data.format ? data.format.toUpperCase() : "—",
            tone: "blue",
            icon: "record",
            tabId: "report-job-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="report-job-overview"
            title={t(locale, "detail.overview")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "common.details")}
                  description={t(locale, "reports.description")}
                  icon="report"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="shield"
                      label={t(locale, "common.status")}
                      value={<StatusBadge status={status} locale={locale} />}
                    />
                    <DetailField
                      icon="calendar"
                      label={t(locale, "common.created")}
                      value={data.createdAt ? formatDate(data.createdAt, locale) : "—"}
                    />
                    {data.completedAt ? (
                      <DetailField
                        icon="calendar"
                        label={t(locale, "reports.completedAt")}
                        value={formatDate(data.completedAt, locale)}
                      />
                    ) : null}
                    {data.expiresAt ? (
                      <DetailField
                        icon="calendar"
                        label={t(locale, "reports.expiresAt")}
                        value={formatDate(data.expiresAt, locale)}
                      />
                    ) : null}
                    {data.format ? (
                      <DetailField
                        icon="record"
                        label={t(locale, "reports.format")}
                        value={data.format.toUpperCase()}
                      />
                    ) : null}
                    {data.error ? (
                      <DetailField
                        icon="audit"
                        label={t(locale, "reports.error")}
                        value={data.error}
                      />
                    ) : null}
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
              lifecycle={
                <DetailLifecyclePanel
                  locale={locale}
                  title={t(locale, "reports.download")}
                  description={t(locale, "common.lifecycleHint")}
                  status={data.status}
                  statusMessage={
                    <>
                      {t(locale, "common.statusCurrently")}{" "}
                      <strong>{titleCase(status)}</strong>
                    </>
                  }
                >
                  <ReportJobPoller
                    locale={locale}
                    initialStatus={status}
                    reportCode={data.reportCode ?? data.jobCode}
                    createdAt={data.createdAt}
                    expiresAt={data.expiresAt}
                    downloadPath={downloadPath}
                  />
                </DetailLifecyclePanel>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}