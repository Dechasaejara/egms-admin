import { USER_TYPES } from "@/lib/api/types";
import { updateUserAction } from "@/features/users/actions";
import type { AuthUser } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
  return (
    <MutationForm action={updateUserAction.bind(null, user.id)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.firstName")}
            name="firstName"
            defaultValue={user.firstName ?? ""}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.lastName")}
            name="lastName"
            defaultValue={user.lastName ?? ""}
          />
        </FormGridItem>
        <FormGridRow>
          <TextField
            label={t(locale, "common.email")}
            name="email"
            type="email"
            defaultValue={user.email ?? ""}
          />
        </FormGridRow>
        <FormGridRow>
          <DropdownField
            label={t(locale, "common.userType")}
            locale={locale}
            name="userType"
            defaultValue={user.userType}
            options={USER_TYPES.map((type) => ({
              value: type,
              label: type,
            }))}
          />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
