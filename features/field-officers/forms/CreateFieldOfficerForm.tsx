import { createFieldOfficerAction } from "@/features/field-officers/actions";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function CreateFieldOfficerForm({
  locale,
  modal = false,
}: {
  locale: Locale;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={createFieldOfficerAction}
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
            hint={t(locale, "fieldOfficers.usernameHint")}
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
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "account.middleName")}
            name="middleName"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "fieldOfficers.phone")}
            name="phone"
            type="tel"
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "fieldOfficers.create")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
