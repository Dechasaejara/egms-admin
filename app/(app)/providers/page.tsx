import {
  upsertProviderAction,
  upsertProviderCredentialAction,
} from "@/lib/actions/admin";
import { listExternalSystems } from "@/lib/api/admin";
import { EXTERNAL_SYSTEM_TYPES } from "@/lib/api/types";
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
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "admin.providersTitle")}
        description={t(locale, "admin.providersBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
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
      <MutationForm
        action={upsertProviderAction}
        locale={locale}
        className="card grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required />
        </Field>
        <Field label={t(locale, "common.name")}>
          <input className="field" name="name" required />
        </Field>
        <Field label={t(locale, "common.type")}>
          <select className="field" name="type" required>
            {EXTERNAL_SYSTEM_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "admin.baseUrl")}>
          <input className="field" name="baseUrl" />
        </Field>
        <Field label={t(locale, "admin.timeout")}>
          <input className="field" name="timeoutMs" type="number" min={0} />
        </Field>
        <Field label={t(locale, "admin.retries")}>
          <input className="field" name="maxRetries" type="number" min={0} />
        </Field>
        <label className="flex min-h-[var(--touch)] items-center gap-3">
          <input type="checkbox" name="enabled" defaultChecked />
          <span>{t(locale, "admin.enabled")}</span>
        </label>
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </MutationForm>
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
    </div>
  );
}
