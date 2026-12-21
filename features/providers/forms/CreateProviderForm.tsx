import { upsertProviderAction } from "@/lib/actions/admin";
import { EXTERNAL_SYSTEM_TYPES } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function CreateProviderForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={upsertProviderAction} locale={locale}>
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
            label={t(locale, "common.type")}
            locale={locale}
            name="type"
            required
            defaultValue={EXTERNAL_SYSTEM_TYPES[0]}
            options={EXTERNAL_SYSTEM_TYPES.map((type) => ({
              value: type,
              label: type,
            }))}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.baseUrl")}
            name="baseUrl"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.timeout")}
            name="timeoutMs"
            type="number"
            min={0}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.retries")}
            name="maxRetries"
            type="number"
            min={0}
          />
        </FormGridItem>
        <FormGridRow>
          <SwitchField
            name="enabled"
            label={t(locale, "admin.enabled")}
            defaultChecked
          />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
