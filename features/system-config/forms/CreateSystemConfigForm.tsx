import { upsertConfigAction } from "@/lib/actions/admin";
import { SystemConfigValueFields } from "@/features/system-config/forms/SystemConfigValueFields";
import { Field } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateSystemConfigForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={upsertConfigAction} locale={locale} validateKey="systemConfig">
      <input type="hidden" name="_modal" value="1" />
      <FormGrid className={MODAL_FORM_GRID_CLASS}>
        <SystemConfigValueFields locale={locale} modal />
        <FormGridItem span={6}>
          <Field label={t(locale, "admin.environment")}>
            <input className="field" name="environment" defaultValue="default" autoComplete="off" />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.notes")}>
            <input className="field" name="description" autoComplete="off" />
          </Field>
        </FormGridItem>
        <FormGridRow>
          <label className="flex min-h-[var(--touch)] items-center gap-3">
            <input type="checkbox" name="isSensitive" />
            <span>{t(locale, "admin.sensitive")}</span>
          </label>
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}