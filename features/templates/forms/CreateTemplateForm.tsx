import { upsertTemplateAction } from "@/lib/actions/admin";
import {
  NOTIFICATION_CHANNELS,
  type AdminReferenceRow,
  type ReferenceItem,
} from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { TextArea, TextField } from "@/components/ui/TextField";
import { NOTIFICATION_TEMPLATE_STATUSES } from "@/features/templates/schemas";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function languageLabel(item: AdminReferenceRow | ReferenceItem) {
  return item.nameEn || ("name" in item ? item.name : undefined) || item.code;
}

export function CreateTemplateForm({
  locale,
  languages,
}: {
  locale: Locale;
  languages: QueryResult<(AdminReferenceRow | ReferenceItem)[]>;
}) {
  return (
    <MutationForm action={upsertTemplateAction} locale={locale}>
      <FormGrid className={MODAL_FORM_GRID_CLASS}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.code")}
            name="code"
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.name")}
            name="name"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "admin.channel")}
            locale={locale}
            name="channel"
            required
            defaultValue={NOTIFICATION_CHANNELS[0]}
            options={NOTIFICATION_CHANNELS.map((channel) => ({
              value: channel,
              label: channel,
            }))}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "admin.languageId")}
            locale={locale}
            name="languageId"
            required
            options={
              languages.ok
                ? languages.data.map((item) => ({
                    value: item.id,
                    label: languageLabel(item),
                  }))
                : []
            }
          />
        </FormGridItem>
        {!languages.ok ? (
          <FormGridRow>
            <SectionFailure locale={locale} error={languages.error} />
          </FormGridRow>
        ) : null}
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.subject")}
            name="subject"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue="ACTIVE"
            options={NOTIFICATION_TEMPLATE_STATUSES.map((status) => ({
              value: status,
              label: status,
            }))}
          />
        </FormGridItem>
        <FormGridRow>
          <TextArea
            label={t(locale, "admin.body")}
            name="body"
            rows={6}
            required
          />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
