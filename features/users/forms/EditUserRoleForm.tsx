"use client";

import { useMemo, useState } from "react";
import { removeRoleAction, replaceUserRoleAction } from "@/features/users/actions";
import type { AdminPermission, Organization } from "@/lib/api/types";
import type { UserRoleOption } from "@/features/users/forms/AssignUserRoleForm";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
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
    <FormGrid className={MODAL_FORM_GRID_CLASS}>
      <MutationForm action={replaceUserRoleAction.bind(null, userId)} locale={locale}>
        <input type="hidden" name="_modal" value="1" />
        <input type="hidden" name="previousRoleId" value={roleId} />
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow>
        <p className="-mt-2 text-xs text-muted">{t(locale, "users.roleOrganizationHint")}</p>
        </FormGridRow>
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.update")}</SubmitButton>
        </FormGridRow>
      </MutationForm>

      <FormGridRow className="border-t border-hairline pt-4">
      <MutationForm
        action={removeRoleAction.bind(null, userId, roleId)}
        locale={locale}
        className="w-full"
      >
        <input type="hidden" name="_modal" value="1" />
        <SubmitButton locale={locale} variant="danger" layout="full">
          {t(locale, "common.remove")}
        </SubmitButton>
      </MutationForm>
      </FormGridRow>
    </FormGrid>
  );
}
