import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { upsertJobScheduleAction } from "@/lib/actions/admin";
import { cleanupUploadsAction } from "@/lib/actions/operations";
import { listJobSchedules } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { ButtonLink } from "@/components/ui/Button";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function JobsPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const schedules = await query((token) => listJobSchedules(token));
  if (!schedules.ok) {
    return <PageFailure locale={locale} error={schedules.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.jobsTitle")}
        description={t(locale, "admin.jobsBody")}
        actions={
          <ButtonLink href="/reports" variant="secondary">
            {t(locale, "nav.exports")}
          </ButtonLink>
        }
      />
      <PageListShell>
      <DataGrid
        locale={locale}
        features={LIST_GRID_FEATURES}
        toolbar={
          <MutationForm action={cleanupUploadsAction} locale={locale}>
            <SubmitButton locale={locale} variant="secondary" size="sm">
              {t(locale, "ops.cleanupUploads")}
            </SubmitButton>
          </MutationForm>
        }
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
      </PageListShell>
    </>
  );

}
