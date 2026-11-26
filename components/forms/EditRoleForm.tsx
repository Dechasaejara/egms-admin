import { updateRoleAction } from "@/lib/actions/admin";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { keepsAdminSystem, organizationalRoleAllowed } from "@/lib/admin-roles";
import { PermissionChecklist } from "@/components/forms/PermissionChecklist";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateRoleAction.bind(null, role.id)}
      locale={locale}
      className={modal ? "grid gap-4" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input type="hidden" name="code" value={role.code} />
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" value={role.code} readOnly disabled />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" defaultValue={role.name} required />
      </Field>
      <div className={span2}>
        <Field label={t(locale, "common.notes")}>
          <textarea
            className="field"
            name="description"
            rows={3}
            defaultValue={role.description ?? ""}
          />
        </Field>
      </div>
      <div className={span2}>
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
      </div>
      <div className={span2}>
        <PermissionChecklist
          locale={locale}
          permissions={permissions}
          permissionsError={permissionsError}
          selected={selected}
          lockedCodes={lockedCodes}
        />
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
