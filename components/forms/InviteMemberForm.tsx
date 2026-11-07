"use client";

import { useState } from "react";
import { inviteMemberAction } from "@/lib/actions/organizations";
import type { AssignableRole } from "@/lib/api/organizations";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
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
      className="page-form-grid"
    >
      <Field label={t(locale, "orgs.userId")}>
        <input className="field font-mono" name="userId" required />
      </Field>
      {rolesError ? (
        <div className="page-form-grid-span-2">
          <SectionFailure locale={locale} error={rolesError} />
        </div>
      ) : (
        <div>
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
        </div>
      )}
      <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "orgs.invite")}
      </SubmitButton>
    </MutationForm>
  );
}
