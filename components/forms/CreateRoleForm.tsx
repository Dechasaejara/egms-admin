import { createRoleAction } from "@/lib/actions/admin";
import type { AdminPermission } from "@/lib/api/types";
import { PermissionChecklist } from "@/components/forms/PermissionChecklist";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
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
    <MutationForm
      action={createRoleAction}
      locale={locale}
      className="grid gap-4"
      validateKey="role"
    >
      <input type="hidden" name="_modal" value="1" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required autoComplete="off" />
        </Field>
        <Field label={t(locale, "common.name")}>
          <input className="field" name="name" required autoComplete="off" />
        </Field>
      </div>
      <Field label={t(locale, "common.notes")}>
        <textarea className="field" name="description" rows={3} />
      </Field>
      <label className="flex min-h-[var(--touch)] items-start gap-3">
        <input type="checkbox" name="isOrganizational" className="mt-1" />
        <span>
          <span className="block text-sm font-medium">{t(locale, "admin.isOrganizational")}</span>
          <span className="block text-xs text-muted">{t(locale, "admin.isOrganizationalHint")}</span>
        </span>
      </label>
      <PermissionChecklist
        locale={locale}
        permissions={permissions}
        permissionsError={permissionsError}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
