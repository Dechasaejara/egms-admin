"use client";

import { useState } from "react";
import { inviteMemberAction } from "@/features/organizations/actions";
import type { AssignableRole } from "@/lib/api/organizations";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  PAGE_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function InviteMemberForm({
  locale,
  organizationId,
  roles,
  rolesError,
}: {
  locale: Locale;
  organizationId: string;
  roles: AssignableRole[] | null;
  rolesError?: QueryFailure;
}) {
  const [roleCode, setRoleCode] = useState("");
  const roleOptions = (roles ?? []).map((role) => ({
    value: role.code,
    label: `${role.name} (${role.code})`,
    searchText: `${role.name} ${role.code}`,
  }));

  return (
    <MutationForm
      action={inviteMemberAction.bind(null, organizationId)}
      locale={locale}
    >
      <FormGrid className={PAGE_FORM_GRID_CLASS}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.username")}
            name="username"
            required
            autoComplete="off"
            spellCheck={false}
            pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{1,63}"
            title={t(locale, "validation.invalidUsername")}
            hint={t(locale, "users.usernameHint")}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.email")}
            name="email"
            type="email"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={4}>
          <TextField
            label={t(locale, "common.firstName")}
            name="firstName"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={4}>
          <TextField
            label={t(locale, "account.middleName")}
            name="middleName"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={4}>
          <TextField
            label={t(locale, "common.lastName")}
            name="lastName"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.phone")}
            name="phone"
            type="tel"
            autoComplete="off"
          />
        </FormGridItem>
        {rolesError ? (
          <FormGridRow>
            <SectionFailure locale={locale} error={rolesError} />
          </FormGridRow>
        ) : (
          <FormGridItem span={6}>
            <DropdownField
              label={t(locale, "orgs.assignableRole")}
              locale={locale}
              name="roleCode"
              value={roleCode}
              onValueChange={setRoleCode}
              required
              clearable={false}
              placeholder={t(locale, "orgs.assignableRolePlaceholder")}
              options={roleOptions}
            />
            <p className="mt-1 text-xs text-muted">{t(locale, "orgs.assignableRoleHint")}</p>
          </FormGridItem>
        )}
        <FormGridRow>
          <SubmitButton locale={locale} className="sm:w-fit">
            {t(locale, "orgs.invite")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
