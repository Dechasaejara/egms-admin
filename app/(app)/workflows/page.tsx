import { upsertWorkflowAction } from "@/lib/actions/admin";
import { listWorkflowInstances, listWorkflows } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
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

export default async function WorkflowsPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [workflows, instances] = await Promise.all([
    query((token) => listWorkflows(token)),
    query((token) => listWorkflowInstances(token)),
  ]);
  if (!workflows.ok) {
    return <PageFailure locale={locale} error={workflows.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "admin.workflowsTitle")}
        description={t(locale, "admin.workflowsBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={workflows.data.map((item) => item.id ?? item.code)}
        create={{
          label: t(locale, "common.add"),
          title: t(locale, "admin.workflowsTitle"),
          description: t(locale, "admin.workflowsBody"),
          form: (
            <MutationForm action={upsertWorkflowAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
              <Field label={t(locale, "common.code")}>
                <input className="field font-mono" name="code" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "common.name")}>
                <input className="field" name="name" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "admin.entityType")}>
                <input className="field" name="entityType" required autoComplete="off" />
              </Field>
              <label className="flex min-h-[var(--touch)] items-center gap-3 sm:col-span-2">
                <input type="checkbox" name="isActive" defaultChecked />
                <span>{t(locale, "admin.active")}</span>
              </label>
              <div className="sm:col-span-2">
                <Field label={t(locale, "admin.definition")}>
                  <textarea className="field font-mono" name="definitionJson" rows={6} defaultValue="{}" required />
                </Field>
              </div>
              <div className="col-span-full flex justify-end">
                <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
              </div>
            </MutationForm>
          ),
        }}
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.entityType"),
          t(locale, "admin.active"),
        ]}
        empty={t(locale, "admin.emptyWorkflows")}
        rows={workflows.data.map((item) => [
          <span key={`${item.code}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.entityType,
          item.isActive ? t(locale, "admin.active") : "—",
        ])}
      />
      <section className="space-y-4">
        <h2 className="font-semibold">{t(locale, "admin.instances")}</h2>
        {instances.ok ? (
          <DataGrid
            locale={locale}
            features={{ filters: true }}
            rowIds={instances.data.map((item) => item.id)}
            columns={[
              t(locale, "common.code"),
              t(locale, "admin.entityType"),
              t(locale, "common.status"),
              t(locale, "common.created"),
            ]}
            empty={t(locale, "admin.emptyInstances")}
            rows={instances.data.map((item) => [
              item.workflowCode ?? item.id,
              item.entityType ?? "—",
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              formatDate(item.createdAt, locale),
            ])}
          />
        ) : (
          <SectionFailure locale={locale} error={instances.error} />
        )}
      </section>
    </>
  );

}
