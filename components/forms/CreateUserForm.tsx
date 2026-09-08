import { USER_TYPES } from "@/lib/api/types";
import type { Organization } from "@/lib/api/types";
import { createUserAction } from "@/lib/actions/users";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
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
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
      validateKey="user"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <Field label={t(locale, "common.username")}>
          <input className="field" name="username" required autoComplete="off" />
        </Field>
      </div>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <Field label={t(locale, "common.email")}>
          <input className="field" name="email" type="email" required autoComplete="off" />
        </Field>
      </div>
      <Field label={t(locale, "common.firstName")}>
        <input className="field" name="firstName" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.lastName")}>
        <input className="field" name="lastName" required autoComplete="off" />
      </Field>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <DropdownField
          label={t(locale, "common.userType")}
          locale={locale}
          name="userType"
          required
          searchable={false}
          clearable={false}
          defaultValue={USER_TYPES[0]}
          options={USER_TYPES.map((type) => ({
            value: type,
            label: type,
          }))}
        />
      </div>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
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
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal
            ? "col-span-full w-full sm:ml-auto sm:w-auto"
            : "page-form-grid-span-2 w-full sm:w-fit"
        }
      >
        {t(locale, "users.create")}
      </SubmitButton>
    </MutationForm>
  );
}
