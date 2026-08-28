import Link from "next/link";
import { upsertConfigAction } from "@/lib/actions/admin";
import { listSystemConfig } from "@/lib/api/admin";
import type { SystemConfig } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

function configRedacted(config: SystemConfig) {
  if (config.redacted || config.isSensitive) return true;
  const value = config.value;
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      "redacted" in value &&
      (value as { redacted?: boolean }).redacted,
  );
}

function configValue(config: SystemConfig, locale: Locale) {
  if (configRedacted(config)) return t(locale, "admin.redacted");
  try {
    return JSON.stringify(config.value);
  } catch {
    return String(config.value ?? "");
  }
}

export default async function SystemConfigPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const configs = await query((token) => listSystemConfig(token));
  if (!configs.ok) {
    return <PageFailure locale={locale} error={configs.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "admin.configTitle")}
        description={t(locale, "admin.configBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={configs.data.map((item) => item.key)}
        viewHref="/system-config/{id}"
        columns={[
          t(locale, "admin.configKey"),
          t(locale, "admin.configValue"),
          t(locale, "admin.environment"),
          t(locale, "common.details"),
        ]}
        empty={t(locale, "admin.emptyConfig")}
        rows={configs.data.map((item) => [
          <span key={`${item.key}-k`} className="font-mono">
            {item.key}
          </span>,
          <span key={`${item.key}-v`} className="font-mono text-xs">
            {configValue(item, locale)}
          </span>,
          item.environment ?? "default",
          <Link key={`${item.key}-l`} href={`/system-config/${encodeURIComponent(item.key)}`} className="text-brand">
            {t(locale, "admin.revisions")}
          </Link>,
        ])}
      />
      <MutationForm
        action={upsertConfigAction}
        locale={locale}
        className="card grid gap-4 p-5 sm:grid-cols-2"
      >
        <Field label={t(locale, "admin.configKey")}>
          <input className="field font-mono" name="key" required />
        </Field>
        <Field label={t(locale, "admin.environment")}>
          <input className="field" name="environment" defaultValue="default" />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t(locale, "admin.configValue")}>
            <textarea className="field font-mono" name="valueJson" rows={5} defaultValue="{}" required />
          </Field>
        </div>
        <Field label={t(locale, "common.notes")}>
          <input className="field" name="description" />
        </Field>
        <label className="flex min-h-[var(--touch)] items-center gap-3">
          <input type="checkbox" name="isSensitive" />
          <span>{t(locale, "admin.sensitive")}</span>
        </label>
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
