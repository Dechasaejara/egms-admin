"use client";

import { useMemo, useState } from "react";
import { removeRoleAction, replaceUserRoleAction } from "@/lib/actions/users";
import type { AdminPermission, Organization } from "@/lib/api/types";
import type { UserRoleOption } from "@/components/forms/AssignUserRoleForm";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function EditUserRoleForm({
  locale,
  userId,
  roleId,
  organizationId,
  roles,
  organizations,
}: {
  locale: Locale;
  userId: string;
  roleId: string;
  organizationId?: string;
  roles: UserRoleOption[];
  organizations: Organization[];
}) {
  const [selectedRoleId, setSelectedRoleId] = useState(roleId);
  const selected = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );
  const permissions: AdminPermission[] = selected?.permissions ?? [];

  return (
    <div className="grid gap-4">
      <MutationForm
        action={replaceUserRoleAction.bind(null, userId)}
        locale={locale}
        className="grid gap-4"
      >
        <input type="hidden" name="_modal" value="1" />
        <input type="hidden" name="previousRoleId" value={roleId} />
        <DropdownField
          label={t(locale, "users.roles")}
          locale={locale}
          name="roleIds"
          required
          value={selectedRoleId}
          onValueChange={setSelectedRoleId}
          searchable
          placeholder={t(locale, "users.selectRole")}
          options={roles.map((role) => ({
            value: role.id,
            label: `${role.name} (${role.code})`,
            searchText: `${role.name} ${role.code}`,
          }))}
        />
        <DropdownField
          label={t(locale, "users.roleOrganization")}
          locale={locale}
          name="organizationId"
          defaultValue={organizationId ?? ""}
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
        <p className="-mt-2 text-xs text-muted">{t(locale, "users.roleOrganizationHint")}</p>
        <div className="access-user-role-perms">
          <p className="label">{t(locale, "admin.permissions")}</p>
          <p className="access-perm-hint">{t(locale, "users.rolePermissionsHint")}</p>
          {permissions.length > 0 ? (
            <ul className="access-user-role-perm-list">
              {permissions.map((permission) => (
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
        <div className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.update")}</SubmitButton>
        </div>
      </MutationForm>

      <MutationForm
        action={removeRoleAction.bind(null, userId, roleId)}
        locale={locale}
        className="border-t border-hairline pt-4"
      >
        <input type="hidden" name="_modal" value="1" />
        <SubmitButton locale={locale} variant="danger" layout="full">
          {t(locale, "common.remove")}
        </SubmitButton>
      </MutationForm>
    </div>
  );
}
