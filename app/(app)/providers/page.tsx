import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import {
  upsertProviderCredentialAction,
} from "@/lib/actions/admin";
import { listExternalSystems } from "@/lib/api/admin";
import { CreateProviderForm } from "@/components/forms/CreateProviderForm";
import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProvidersPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const systems = await query((token) => listExternalSystems(token));
  if (!systems.ok) {
    return <PageFailure locale={locale} error={systems.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "admin.providersTitle")}
        description={t(locale, "admin.providersBody")}
        locale={locale}
      />
      <PageListShell>
      <DataGrid
        locale={locale}
        features={LIST_GRID_FEATURES}
        create={{
          label: t(locale, "admin.newProvider"),
          title: t(locale, "admin.newProvider"),
          description: t(locale, "admin.providersBody"),
          form: <CreateProviderForm locale={locale} />,
        }}
        edit={{
          title: t(locale, "admin.credentials"),
          description: t(locale, "admin.credentialMeta"),
          forms: Object.fromEntries(
            systems.data.map((system) => [
              system.id,
              <div key={system.id} className="grid gap-4">
                <ul className="ui-section-desc space-y-2">
                  {(system.credentials ?? []).map((credential, index) => (
                    <li key={`${system.id}-${index}`}>
                      {credential.credentialType ?? "—"}
                      {" · "}
                      {credential.active ? t(locale, "admin.active") : t(locale, "status.RETIRED")}
                      {" · "}
                      {formatDate(credential.validFrom, locale)}
                      {" – "}
                      {formatDate(credential.validTo, locale)}
                    </li>
                  ))}
                </ul>
                <MutationForm
                  action={upsertProviderCredentialAction.bind(null, system.id)}
                  locale={locale}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <Field label={t(locale, "admin.credentialType")}>
                    <input className="field" name="credentialType" defaultValue="api_key" required />
                  </Field>
                  <Field label={t(locale, "admin.secretRef")}>
                    <input className="field font-mono" name="secretRef" autoComplete="off" required />
                  </Field>
                  <Field label={t(locale, "reference.effectiveFrom")}>
                    <DateField locale={locale} mode="datetime" name="validFrom" />
                  </Field>
                  <Field label={t(locale, "reference.effectiveTo")}>
                    <DateField locale={locale} mode="datetime" name="validTo" />
                  </Field>
                  <label className="flex min-h-[var(--touch)] items-center gap-3">
                    <input type="checkbox" name="active" defaultChecked />
                    <span>{t(locale, "admin.active")}</span>
                  </label>
                  <SubmitButton locale={locale} className="col-span-full w-full sm:ml-auto sm:w-auto">
                    {t(locale, "admin.credentials")}
                  </SubmitButton>
                </MutationForm>
              </div>,
            ]),
          ),
        }}
        rowIds={systems.data.map((item) => item.id)}
        mobilePrimaryColumnId="column-1"
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "common.type"),
          t(locale, "admin.baseUrl"),
          t(locale, "admin.enabled"),
        ]}
        empty={t(locale, "admin.emptyProviders")}
        rows={systems.data.map((item) => [
          <span key={`${item.id}-c`} className="font-mono">
            {item.code}
          </span>,
          item.name,
          item.type,
          item.baseUrl ?? "—",
          <StatusBadge
            key={`${item.id}-s`}
            status={item.enabled ? "ACTIVE" : "RETIRED"}
            locale={locale}
          />,
        ])}
      />
      </PageListShell>
    </>
  );

}
