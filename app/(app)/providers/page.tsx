import {
  upsertProviderCredentialAction,
} from "@/lib/actions/admin";
import { listExternalSystems } from "@/lib/api/admin";
import { CreateProviderForm } from "@/components/forms/CreateProviderForm";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function ProvidersPage() {
  const locale = await getLocale();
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
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        create={{
          label: t(locale, "admin.newProvider"),
          title: t(locale, "admin.newProvider"),
          description: t(locale, "admin.providersBody"),
          form: <CreateProviderForm locale={locale} />,
        }}
        rowIds={systems.data.map((item) => item.id)}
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
      {systems.data.map((system) => (
        <section key={system.id} className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold">{system.name}</h2>
            <p className="text-sm text-ink-soft">{t(locale, "admin.credentialMeta")}</p>
          </div>
          <ul className="text-sm text-ink-soft">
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
              <input className="field" type="datetime-local" name="validFrom" />
            </Field>
            <Field label={t(locale, "reference.effectiveTo")}>
              <input className="field" type="datetime-local" name="validTo" />
            </Field>
            <label className="flex min-h-[var(--touch)] items-center gap-3">
              <input type="checkbox" name="active" defaultChecked />
              <span>{t(locale, "admin.active")}</span>
            </label>
            <SubmitButton locale={locale}>{t(locale, "admin.credentials")}</SubmitButton>
          </MutationForm>
        </section>
      ))}
    </>
  );

}
