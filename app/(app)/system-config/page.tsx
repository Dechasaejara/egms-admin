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
    <>
      <PageHeader
        title={t(locale, "admin.configTitle")}
        description={t(locale, "admin.configBody")}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={configs.data.map((item) => item.key)}
        viewHref="/system-config/{id}"
        create={{
          label: t(locale, "common.save"),
          title: t(locale, "admin.configTitle"),
          description: t(locale, "admin.configBody"),
          form: (
            <MutationForm action={upsertConfigAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
              <Field label={t(locale, "admin.configKey")}>
                <input className="field font-mono" name="key" required autoComplete="off" />
              </Field>
              <Field label={t(locale, "admin.environment")}>
                <input className="field" name="environment" defaultValue="default" autoComplete="off" />
              </Field>
              <div className="sm:col-span-2">
                <Field label={t(locale, "admin.configValue")}>
                  <textarea className="field font-mono" name="valueJson" rows={5} defaultValue="{}" required />
                </Field>
              </div>
              <Field label={t(locale, "common.notes")}>
                <input className="field" name="description" autoComplete="off" />
              </Field>
              <label className="flex min-h-[var(--touch)] items-center gap-3 sm:col-span-2">
                <input type="checkbox" name="isSensitive" />
                <span>{t(locale, "admin.sensitive")}</span>
              </label>
              <div className="col-span-full flex justify-end">
                <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
              </div>
            </MutationForm>
          ),
        }}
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
    </>
  );

}
