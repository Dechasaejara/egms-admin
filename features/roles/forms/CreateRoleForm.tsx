import { createRoleAction } from "@/lib/actions/admin";
import type { AdminPermission } from "@/lib/api/types";
import { PermissionChecklist } from "@/features/roles/forms/PermissionChecklist";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateRoleForm({
  locale,
  permissions,
  permissionsError,
}: {
  locale: Locale;
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
}) {
  return (
    <MutationForm action={createRoleAction} locale={locale} validateKey="role">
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
        <FormGridRow>
          <TextArea label={t(locale, "common.notes")} name="description" rows={3} />
        </FormGridRow>
        <FormGridRow>
          <label className="flex min-h-[var(--touch)] items-start gap-3">
            <input type="checkbox" name="isOrganizational" className="mt-1" />
            <span>
              <span className="block text-sm font-medium">{t(locale, "admin.isOrganizational")}</span>
              <span className="block text-xs text-muted">{t(locale, "admin.isOrganizationalHint")}</span>
            </span>
          </label>
        </FormGridRow>
        <FormGridRow>
          <PermissionChecklist
            locale={locale}
            permissions={permissions}
            permissionsError={permissionsError}
          />
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}