import { updateRoleAction } from "@/lib/actions/admin";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { keepsAdminSystem, organizationalRoleAllowed } from "@/lib/admin-roles";
import { PermissionChecklist } from "@/features/roles/forms/PermissionChecklist";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { roleSelectedPermissionIds } from "@/lib/role-permissions";

export function EditRoleForm({
  locale,
  role,
  permissions,
  permissionsError,
  modal = false,
}: {
  locale: Locale;
  role: AdminRole;
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
  modal?: boolean;
}) {
  const selected = roleSelectedPermissionIds(role, permissions ?? []);
  const organizational = organizationalRoleAllowed(role.code);
  const lockedCodes = keepsAdminSystem(role.code) ? new Set(["admin:system"]) : undefined;

  return (
    <MutationForm
      action={updateRoleAction.bind(null, role.id)}
      locale={locale}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input type="hidden" name="code" value={role.code} />
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.code")}
            value={role.code}
            readOnly
            disabled
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.name")}
            name="name"
            defaultValue={role.name}
            required
          />
        </FormGridItem>
        <FormGridRow>
          <TextArea
            label={t(locale, "common.notes")}
            name="description"
            rows={3}
            defaultValue={role.description ?? ""}
          />
        </FormGridRow>
        <FormGridRow>
          <label className="flex min-h-[var(--touch)] items-start gap-3">
            <input
              type="checkbox"
              name="isOrganizational"
              className="mt-1"
              defaultChecked={Boolean(role.isOrganizational) && organizational}
              disabled={!organizational}
            />
            <span>
              <span className="block text-sm font-medium">{t(locale, "admin.isOrganizational")}</span>
              <span className="block text-xs text-muted">
                {organizational
                  ? t(locale, "admin.isOrganizationalHint")
                  : t(locale, "admin.organizationalBlocked")}
              </span>
            </span>
          </label>
        </FormGridRow>
        <FormGridRow>
          <PermissionChecklist
            locale={locale}
            permissions={permissions}
            permissionsError={permissionsError}
            selected={selected}
            lockedCodes={lockedCodes}
          />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}