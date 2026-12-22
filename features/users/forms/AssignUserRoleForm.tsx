"use client";

import { useMemo, useState } from "react";
import { assignRolesAction } from "@/features/users/actions";
import type { AdminPermission, Organization } from "@/lib/api/types";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export type UserRoleOption = {
  id: string;
  code: string;
  name: string;
  isOrganizational?: boolean;
  permissions: AdminPermission[];
};

export function AssignUserRoleForm({
  locale,
  userId,
  roles,
  organizations,
}: {
  locale: Locale;
  userId: string;
  roles: UserRoleOption[];
  organizations: Organization[];
}) {
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const selected = useMemo(
    () => roles.find((role) => role.id === roleId) ?? null,
    [roleId, roles],
  );

  return (
    <MutationForm action={assignRolesAction.bind(null, userId)} locale={locale}>
      <input type="hidden" name="_modal" value="1" />
      <FormGrid className={MODAL_FORM_GRID_CLASS}>
      <FormGridRow>
      <DropdownField
        label={t(locale, "users.roles")}
        locale={locale}
        name="roleIds"
        required
        value={roleId}
        onValueChange={setRoleId}
        searchable
        placeholder={t(locale, "users.selectRole")}
        options={roles.map((role) => ({
          value: role.id,
          label: `${role.name} (${role.code})`,
          searchText: `${role.name} ${role.code}`,
        }))}
      />
      </FormGridRow>
      <FormGridRow>
      <DropdownField
        label={t(locale, "users.roleOrganization")}
        locale={locale}
        name="organizationId"
        defaultValue=""
        clearable={false}
        searchable
        placeholder={t(locale, "users.roleOrganizationNone")}
        options={[
          { value: "", label: t(locale, "users.roleOrganizationNone") },
          ...organizations.map((organization) => ({
            value: organization.id,
            label: geoLabel(
              { nameEn: organization.legalNameEn, nameAm: organization.legalNameAm },
              locale,
            ),
          })),
        ]}
      />
      </FormGridRow>
      <FormGridRow>
      <p className="-mt-2 text-xs text-muted">{t(locale, "users.roleOrganizationHint")}</p>
      </FormGridRow>
      <FormGridRow>
      <div className="access-user-role-perms">
        <p className="label">{t(locale, "admin.permissions")}</p>
        <p className="access-perm-hint">{t(locale, "users.rolePermissionsHint")}</p>
        {selected && selected.permissions.length > 0 ? (
          <ul className="access-user-role-perm-list">
            {selected.permissions.map((permission) => (
              <li key={permission.id} className="access-user-role-perm-item">
                <span className="access-perm-allows">
                  {permission.description?.trim() || permission.name}
                </span>
                <span className="access-perm-code">{permission.code}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="access-perm-empty">{t(locale, "admin.emptyPermissions")}</p>
        )}
      </div>
      </FormGridRow>
      <FormGridRow className="flex justify-end">
        <SubmitButton locale={locale} disabled={!roleId || roles.length === 0}>
          {t(locale, "common.assign")}
        </SubmitButton>
      </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
