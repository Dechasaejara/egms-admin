"use client";

import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { runReportAction } from "@/lib/actions/reports";
import type { ReportDefinition } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function RunReportForm({
  locale,
  definition,
}: {
  locale: Locale;
  definition: ReportDefinition;
}) {
  const formats = definition.formats?.length ? definition.formats : ["csv", "json"];

  return (
    <MutationForm
      action={runReportAction.bind(null, definition.code)}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
    >
      <DropdownField
        label={t(locale, "reports.format")}
        locale={locale}
        name="format"
        required
        clearable={false}
        defaultValue={formats[0] ?? "csv"}
        options={formats.map((format) => ({
          value: format,
          label: format.toUpperCase(),
        }))}
      />
      <Field label={t(locale, "reports.from")}>
        <input className="field" name="from" type="date" autoComplete="off" />
      </Field>
      <Field label={t(locale, "reports.to")}>
        <input className="field" name="to" type="date" autoComplete="off" />
      </Field>
      <Field label={t(locale, "reports.organizationId")}>
        <input
          className="field font-mono"
          name="organizationId"
          autoComplete="off"
          placeholder={t(locale, "common.optional")}
        />
      </Field>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "reports.run")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
