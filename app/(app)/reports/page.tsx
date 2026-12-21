import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { RunReportPanel } from "@/components/reports/RunReportPanel";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listReportDefinitions, listReportJobs } from "@/lib/api/reports";
import type { ReportDefinition } from "@/lib/api/types";
import { canCreateReports, canReadReports } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function definitionName(definition: ReportDefinition) {
  return {
    en: definition.nameEn || definition.name || definition.code,
    am: definition.nameAm,
  };
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadReports(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { run } = params;
  const canRun = canCreateReports(user);
  const [definitions, jobs] = await Promise.all([
    query((token) => listReportDefinitions(token)),
    query((token) => listReportJobs(token, { page: 1, pageSize: 20 })),
  ]);

  if (!definitions.ok) {
    return <PageFailure locale={locale} error={definitions.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reports.title")}
        description={t(locale, "reports.description")}
      />
      <PageListShell className="space-y-6">
        {canRun && definitions.data.length > 0 ? (
          <DetailPanel title={t(locale, "reports.runTitle")}>
            <RunReportPanel locale={locale} definitions={definitions.data} initialCode={run} />
          </DetailPanel>
        ) : null}

        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          rowIds={definitions.data.map((item) => item.code)}
          mobilePrimaryColumnId="column-1"
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "reports.requiredRole"),
            t(locale, "grid.actions"),
          ]}
          empty={t(locale, "reports.emptyDefinitions")}
          rows={definitions.data.map((definition) => {
            const name = definitionName(definition);
            return [
              <span key={`${definition.code}-c`} className="font-mono">
                {definition.code}
              </span>,
              <BilingualName
                key={`${definition.code}-n`}
                en={name.en}
                am={name.am}
                locale={locale}
              />,
              definition.requiredRole ?? "—",
              canRun ? (
                <Link
                  key={`${definition.code}-run`}
                  href={`/reports?run=${encodeURIComponent(definition.code)}`}
                  className="text-sm ui-link"
                >
                  {t(locale, "reports.run")}
                </Link>
              ) : (
                "—"
              ),
            ];
          })}
        />

        <section className="space-y-4">
          <h2 className="font-semibold">{t(locale, "reports.recentJobs")}</h2>
          {jobs.ok ? (
            <DataGrid
              locale={locale}
              features={{ ...LIST_GRID_FEATURES, edit: false }}
              viewHref="/reports/jobs/{id}"
              rowIds={jobs.data.data.map((item) => item.id)}
              columns={[
                t(locale, "common.code"),
                t(locale, "common.status"),
                t(locale, "common.created"),
              ]}
              empty={t(locale, "reports.emptyJobs")}
              rows={jobs.data.data.map((item) => [
                <span key={`${item.id}-c`} className="font-mono">
                  {item.reportCode ?? item.jobCode ?? item.id.slice(0, 8)}
                </span>,
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
                formatDate(item.createdAt, locale),
              ])}
            />
          ) : (
            <SectionFailure locale={locale} error={jobs.error} />
          )}
        </section>
      </PageListShell>
    </>
  );
}
