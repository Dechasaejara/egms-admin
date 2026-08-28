import {
  getVerificationAnalytics,
  getVerificationRiskConfig,
  listSuspiciousReports,
} from "@/lib/api/verification";
import { updateReportStatusAction, updateRiskConfigAction } from "@/lib/actions/verification";
import { VerificationTools } from "@/components/forms/VerificationTools";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { FilterForm, MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireSession();
  const locale = await getLocale();
  const { status } = await searchParams;
  const [reports, analytics, risk] = await Promise.all([
    query((token) => listSuspiciousReports(token, status)),
    query((token) => getVerificationAnalytics(token, 7)),
    query((token) => getVerificationRiskConfig(token)),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "verification.title")}
        description={t(locale, "verification.description")}
      />
      <VerificationTools locale={locale} />
      {analytics.ok ? (
        <section className="card p-5">
          <h2 className="mb-2 font-semibold">{t(locale, "verification.analytics")}</h2>
          <pre className="overflow-auto font-mono text-xs">
            {JSON.stringify(analytics.data, null, 2)}
          </pre>
        </section>
      ) : (
        <SectionFailure locale={locale} error={analytics.error} />
      )}
      {risk.ok ? (
        <MutationForm action={updateRiskConfigAction} locale={locale} className="card grid gap-3 p-5 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">{t(locale, "verification.risk")}</h2>
          <Field label={t(locale, "verification.scanCount")}>
            <input className="field" name="scanCountThreshold" type="number" defaultValue={risk.data.scanCountThreshold} required />
          </Field>
          <Field label={t(locale, "verification.scanWindow")}>
            <input className="field" name="scanCountWindowMinutes" type="number" defaultValue={risk.data.scanCountWindowMinutes} required />
          </Field>
          <Field label={t(locale, "verification.distance")}>
            <input className="field" name="distanceThresholdKm" type="number" defaultValue={risk.data.distanceThresholdKm} required />
          </Field>
          <Field label={t(locale, "verification.travelWindow")}>
            <input className="field" name="travelWindowMinutes" type="number" defaultValue={risk.data.travelWindowMinutes} required />
          </Field>
          <Field label={t(locale, "verification.maxSpeed")}>
            <input className="field" name="maxTravelSpeedKmh" type="number" defaultValue={risk.data.maxTravelSpeedKmh} required />
          </Field>
          <Field label={t(locale, "verification.severity")}>
            <select className="field" name="severity" defaultValue={risk.data.severity}>
              {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <SubmitButton locale={locale} className="btn btn-primary sm:col-span-2 sm:w-fit">
            {t(locale, "common.save")}
          </SubmitButton>
        </MutationForm>
      ) : (
        <SectionFailure locale={locale} error={risk.error} />
      )}
      <div>
        <h2 className="mb-3 font-semibold">{t(locale, "verification.reports")}</h2>
        <FilterForm locale={locale} submitLabel={t(locale, "common.filter")}>
          <Field label={t(locale, "common.status")}>
            <select className="field max-w-xs" name="status" defaultValue={status ?? ""}>
              <option value="">{t(locale, "common.all")}</option>
              {["RECEIVED", "TRIAGED", "LINKED_TO_CASE", "RESOLVED", "DISMISSED"].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </FilterForm>
        {reports.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true, selection: true }}
            rowIds={reports.data.map((report) => report.id)}
            columns={[
              t(locale, "verification.identifier"),
              t(locale, "common.status"),
              t(locale, "verification.updateStatus"),
            ]}
            empty={t(locale, "verification.emptyReports")}
            rows={reports.data.map((report) => [
              <span key={report.id} className="font-mono">
                {report.identifier ?? report.publicReference ?? report.id.slice(0, 8)}
              </span>,
              <StatusBadge key={`${report.id}-s`} status={report.status} locale={locale} />,
              <MutationForm
                key={`${report.id}-f`}
                locale={locale}
                action={updateReportStatusAction.bind(null, report.id)}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <select className="field" name="status" defaultValue={report.status}>
                  {["RECEIVED", "TRIAGED", "LINKED_TO_CASE", "RESOLVED", "DISMISSED"].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <SubmitButton locale={locale} className="btn btn-ghost">
                  {t(locale, "common.save")}
                </SubmitButton>
              </MutationForm>,
            ])}
          />
        ) : (
          <PageFailure locale={locale} error={reports.error} />
        )}
      </div>
    </div>
  );
}
