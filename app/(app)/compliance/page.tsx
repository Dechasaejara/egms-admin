import {
  acknowledgeAlertAction,
  escalateAlertAction,
} from "@/lib/actions/compliance";
import { listComplianceAlerts } from "@/lib/api/compliance";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ComplianceAlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; severity?: string }>;
}) {
  await requireSession();
  const locale = await getLocale();
  const { status, severity } = await searchParams;
  const alerts = await query((token) =>
    listComplianceAlerts(token, { status, severity }),
  );
  if (!alerts.ok) {
    return <PageFailure locale={locale} error={alerts.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "compliance.alerts")}
        description={t(locale, "compliance.description")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        columns={[
          t(locale, "common.details"),
          t(locale, "common.status"),
          t(locale, "common.action"),
        ]}
        empty={t(locale, "compliance.emptyAlerts")}
        rows={alerts.data.map((alert) => [
          <div key={alert.id}>
            <p className="font-medium">{alert.title ?? alert.id.slice(0, 8)}</p>
            <p className="text-xs text-muted">{alert.message}</p>
          </div>,
          <StatusBadge key={`${alert.id}-s`} status={alert.status} locale={locale} />,
          <div key={`${alert.id}-a`} className="flex flex-col gap-2">
            <WorkflowForm
              locale={locale}
              action={acknowledgeAlertAction.bind(null, alert.id)}
              label={t(locale, "compliance.acknowledge")}
              variant="ghost"
            />
            <WorkflowForm
              locale={locale}
              action={escalateAlertAction.bind(null, alert.id)}
              label={t(locale, "compliance.escalate")}
            />
          </div>,
        ])}
      />
    </div>
  );
}
