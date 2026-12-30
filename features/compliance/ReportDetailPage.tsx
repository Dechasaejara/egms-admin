import "server-only";

import Link from "next/link";

import type { AuthUser, SuspiciousReport } from "@/lib/api/types";
import { getSuspiciousReportForFeature } from "@/features/compliance/api";
import { UpdateSuspiciousReportForm } from "@/features/compliance/forms";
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
import { canInspectCompliance, canReadCompliance } from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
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
  const title = item.publicReference ?? t(locale, "verification.reports");
  const entityCode = reportId.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/compliance/reports"
        parentLabel={t(locale, "nav.suspiciousReports")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="audit"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={item.reason}
        status={item.status}
        meta={[
          {
            id: "reference",
            label: t(locale, "verification.publicReference"),
            value: item.publicReference,
            icon: "record",
            mono: true,
          },
          {
            id: "identifier",
            label: t(locale, "verification.identifier"),
            value: item.identifier,
            icon: "stamp",
            mono: true,
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale),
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
            value: item.status ? titleCase(item.status) : "—",
            tone: "primary",
            icon: "shield",
            tabId: "report-overview",
          },
          {
            id: "reference",
            label: t(locale, "verification.publicReference"),
            value: item.publicReference ?? "—",
            tone: "blue",
            icon: "record",
            tabId: "report-overview",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="report-overview"
              title={t(locale, "detail.overview")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewCard
                title={t(locale, "verification.reports")}
                description={t(locale, "verification.description")}
                icon="audit"
              >
                <DetailFieldGrid>
                  <DetailField
                    icon="shield"
                    label={t(locale, "common.status")}
                    value={item.status ? titleCase(item.status) : undefined}
                  />
                  <DetailField
                    icon="record"
                    label={t(locale, "verification.publicReference")}
                    value={item.publicReference}
                    mono
                  />
                  <DetailField
                    icon="stamp"
                    label={t(locale, "verification.identifier")}
                    value={item.identifier}
                    mono
                  />
                  <DetailField
                    icon="audit"
                    label={t(locale, "common.reason")}
                    value={item.reason}
                  />
                  <DetailField
                    icon="audit"
                    label={t(locale, "common.description")}
                    value={item.description}
                  />
                  <DetailField
                    icon="calendar"
                    label={t(locale, "common.created")}
                    value={formatDate(item.createdAt, locale)}
                  />
                </DetailFieldGrid>
              </DetailOverviewCard>
            </DetailPanel>

            {canInspect ? (
              <DetailPanel
                id="report-update"
                title={t(locale, "verification.updateStatus")}
                tabLabel={t(locale, "verification.updateStatus")}
                tabIcon="edit"
              >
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