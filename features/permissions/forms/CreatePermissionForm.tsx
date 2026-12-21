import { createPermissionAction } from "@/lib/actions/admin";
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

export function CreatePermissionForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={createPermissionAction} locale={locale} validateKey="permission">
      <input type="hidden" name="_modal" value="1" />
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
          <TextField
            label={t(locale, "admin.resource")}
            name="resource"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.actionName")}
            name="action"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridRow>
          <TextField
            label={t(locale, "common.notes")}
            name="description"
            autoComplete="off"
          />
        </FormGridRow>
        <FormGridRow>
          <SwitchField name="isSensitive" label={t(locale, "admin.sensitive")} />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
