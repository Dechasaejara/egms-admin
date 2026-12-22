import { USER_TYPES } from "@/lib/api/types";
import type { Organization } from "@/lib/api/types";
import { createUserAction } from "@/features/users/actions";
import { geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateUserForm({
  locale,
  organizations,
  modal = false,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createUserAction}
      locale={locale}
      className={modalFormShellClass(modal, !modal)}
      validateKey="user"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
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
        </FormGridRow>
        <FormGridRow>
          <TextField
            label={t(locale, "common.email")}
            name="email"
            type="email"
            required
            autoComplete="off"
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.firstName")}
            name="firstName"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.lastName")}
            name="lastName"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridRow>
          <DropdownField
            label={t(locale, "common.userType")}
            locale={locale}
            name="userType"
            required
            defaultValue={USER_TYPES[0]}
            options={USER_TYPES.map((type) => ({
              value: type,
              label: type,
            }))}
          />
        </FormGridRow>
        <FormGridRow>
          <DropdownField
            label={t(locale, "common.organization")}
            locale={locale}
            name="organizationId"
            placeholder={t(locale, "common.selectOrganization")}
            options={
              organizations.ok
                ? organizations.data.map((org) => ({
                    value: org.id,
                    label: geoLabel(
                      { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                      locale,
                    ),
                  }))
                : []
            }
          />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "users.create")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}