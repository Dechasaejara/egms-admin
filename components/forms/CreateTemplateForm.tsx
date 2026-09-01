import { upsertTemplateAction } from "@/lib/actions/admin";
import { NOTIFICATION_CHANNELS, type AdminReferenceRow, type ReferenceItem } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function languageLabel(item: AdminReferenceRow | ReferenceItem) {
  return item.nameEn || ("name" in item ? item.name : undefined) || item.code;
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

export function CreateTemplateForm({
  locale,
  languages,
}: {
  locale: Locale;
  languages: QueryResult<(AdminReferenceRow | ReferenceItem)[]>;
}) {
  return (
    <MutationForm action={upsertTemplateAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required autoComplete="off" />
      </Field>
      <DropdownField
        label={t(locale, "admin.channel")}
        locale={locale}
        name="channel"
        required
        searchable={false}
        clearable={false}
        defaultValue={NOTIFICATION_CHANNELS[0]}
        options={NOTIFICATION_CHANNELS.map((channel) => ({
          value: channel,
          label: channel,
        }))}
      />
      <DropdownField
        label={t(locale, "admin.languageId")}
        locale={locale}
        name="languageId"
        required
        clearable={false}
        options={
          languages.ok
            ? languages.data.map((item) => ({
                value: item.id,
                label: languageLabel(item),
              }))
            : []
        }
      />
      {!languages.ok ? (
        <div className="sm:col-span-2">
          <SectionFailure locale={locale} error={languages.error} />
        </div>
      ) : null}
      <Field label={t(locale, "admin.subject")}>
        <input className="field" name="subject" autoComplete="off" />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        searchable={false}
        clearable={false}
        defaultValue="ACTIVE"
        options={STATUS_OPTIONS}
      />
      <div className="sm:col-span-2">
        <Field label={t(locale, "admin.body")}>
          <textarea className="field" name="body" rows={6} required />
        </Field>
      </div>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
