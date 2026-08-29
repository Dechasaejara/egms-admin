import { USER_TYPES } from "@/lib/api/types";
import { createUserAction } from "@/lib/actions/users";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateUserForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm
      action={createUserAction}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
    >
      <input type="hidden" name="_modal" value="1" />
      <div className="sm:col-span-2">
        <Field label={t(locale, "common.username")}>
          <input className="field" name="username" required autoComplete="off" />
        </Field>
      </div>
      <div className="sm:col-span-2">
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
      <div className="sm:col-span-2">
        <Field label={t(locale, "common.userType")}>
          <select className="field" name="userType" required>
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={t(locale, "users.orgIdOptional")}>
          <input className="field" name="organizationId" autoComplete="off" />
        </Field>
      </div>
      <div className="col-span-full flex flex-col gap-2 sm:flex-row sm:justify-end">
        <SubmitButton locale={locale}>{t(locale, "users.create")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
