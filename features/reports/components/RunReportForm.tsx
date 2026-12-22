"use client";

import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { runReportAction } from "@/features/reports/actions";
import type { ReportDefinition } from "@/lib/api/types";
import { REPORT_FORMATS } from "@/features/reports/schemas";
import { t, type Locale } from "@/lib/i18n";

export function RunReportForm({
  locale,
  definition,
}: {
  locale: Locale;
  definition: ReportDefinition;
}) {
  const formats = definition.formats?.length
    ? definition.formats
    : [...REPORT_FORMATS];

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
        <DateField locale={locale} name="from" />
      </Field>
      <Field label={t(locale, "reports.to")}>
        <DateField locale={locale} name="to" />
      </Field>
      <TextField
        label={t(locale, "reports.organizationId")}
        name="organizationId"
        autoComplete="off"
        placeholder={t(locale, "common.optional")}
        className="font-mono"
      />
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "reports.run")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
