import { ReportJobPoller } from "@/components/reports/ReportJobPoller";
import { DetailField, DetailFieldGrid, DetailLayout, DetailPanel } from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getReportJob } from "@/lib/api/reports";
import { canReadReports } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ReportJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadReports(user)) {
    return <ForbiddenState locale={locale} />;
  }

    const job = await queryRecord((token) => getReportJob(token, id));
  if (!job.ok) {
    return <PageFailure locale={locale} error={job.error} />;
  }

  const data = job.data;
  const status = (data.status ?? "QUEUED").toUpperCase();
  const downloadPath = `/reports/jobs/${encodeURIComponent(id)}/download`;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reports.jobTitle")}
        description={data.reportCode ?? data.jobCode ?? id}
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
              <DetailField label={t(locale, "reports.expiresAt")} value={formatDate(data.expiresAt, locale)} />
            ) : null}
            {data.format ? (
              <DetailField label={t(locale, "reports.format")} value={data.format.toUpperCase()} />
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
