import { cancelReportJobAction, upsertJobScheduleAction } from "@/lib/actions/admin";
import { listJobSchedules, listReportJobs } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

const CANCELABLE = new Set(["QUEUED", "RUNNING", "FAILED"]);

export default async function JobsPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [schedules, reportJobs] = await Promise.all([
    query((token) => listJobSchedules(token)),
    query((token) => listReportJobs(token)),
  ]);
  if (!schedules.ok) {
    return <PageFailure locale={locale} error={schedules.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "admin.jobsTitle")}
        description={t(locale, "admin.jobsBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={schedules.data.map((item) => item.id ?? item.jobCode)}
        create={{
          label: t(locale, "common.add"),
          title: t(locale, "admin.jobsTitle"),
          description: t(locale, "admin.jobsBody"),
          form: (
            <MutationForm action={upsertJobScheduleAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
              <Field label={t(locale, "admin.jobCode")}>
                <input className="field font-mono" name="jobCode" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "admin.cron")}>
                <input className="field font-mono" name="cron" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "admin.timezone")}>
                <input className="field" name="timezone" defaultValue="Africa/Addis_Ababa" autoComplete="off" />
              </Field>
              <label className="flex min-h-[var(--touch)] items-center gap-3 sm:col-span-2">
                <input type="checkbox" name="enabled" defaultChecked />
                <span>{t(locale, "admin.enabled")}</span>
              </label>
              <div className="col-span-full flex justify-end">
                <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
              </div>
            </MutationForm>
          ),
        }}
        columns={[
          t(locale, "admin.jobCode"),
          t(locale, "admin.cron"),
          t(locale, "admin.timezone"),
          t(locale, "admin.enabled"),
        ]}
        empty={t(locale, "admin.emptyJobs")}
        rows={schedules.data.map((item) => [
          <span key={`${item.jobCode}-c`} className="font-mono">
            {item.jobCode}
          </span>,
          <span key={`${item.jobCode}-r`} className="font-mono text-xs">
            {item.cron}
          </span>,
          item.timezone ?? "Africa/Addis_Ababa",
          item.enabled ? t(locale, "admin.enabled") : "—",
        ])}
      />
      <section className="space-y-4">
        <h2 className="font-semibold">{t(locale, "admin.reportJobs")}</h2>
        {reportJobs.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true }}
            rowIds={reportJobs.data.map((item) => item.id)}
            columns={[
              t(locale, "admin.jobCode"),
              t(locale, "common.status"),
              t(locale, "common.created"),
              t(locale, "grid.actions"),
            ]}
            empty={t(locale, "admin.emptyReportJobs")}
            rows={reportJobs.data.map((item) => [
              item.jobCode ?? item.id,
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              formatDate(item.createdAt, locale),
              CANCELABLE.has((item.status ?? "").toUpperCase()) ? (
                <ConfirmForm
                  key={`${item.id}-c`}
                  locale={locale}
                  action={cancelReportJobAction.bind(null, item.id)}
                >
                  <Button type="submit" variant="ghost">
                    {t(locale, "admin.cancelJob")}
                  </Button>
                </ConfirmForm>
              ) : (
                "—"
              ),
            ])}
          />
        ) : (
          <SectionFailure locale={locale} error={reportJobs.error} />
        )}
      </section>
    </>
  );

}
