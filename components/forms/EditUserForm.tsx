import { USER_TYPES } from "@/lib/api/types";
import { updateUserAction } from "@/lib/actions/users";
import type { AuthUser } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function EditUserForm({
  locale,
  user,
  modal = false,
}: {
  locale: Locale;
  user: AuthUser;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateUserAction.bind(null, user.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "common.firstName")}>
        <input className="field" name="firstName" defaultValue={user.firstName ?? ""} />
      </Field>
      <Field label={t(locale, "common.lastName")}>
        <input className="field" name="lastName" defaultValue={user.lastName ?? ""} />
      </Field>
      <div className={span2}>
        <Field label={t(locale, "common.email")}>
          <input className="field" name="email" type="email" defaultValue={user.email ?? ""} />
        </Field>
      </div>
      <div className={span2}>
        <DropdownField
          label={t(locale, "common.userType")}
          locale={locale}
          name="userType"
          searchable={false}
          clearable={false}
          defaultValue={user.userType}
          options={USER_TYPES.map((type) => ({
            value: type,
            label: type,
          }))}
        />
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
