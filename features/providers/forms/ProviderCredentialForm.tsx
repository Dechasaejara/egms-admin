import { upsertProviderCredentialAction } from "@/lib/actions/admin";
import type { ExternalSystem } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function ProviderCredentialForm({
  locale,
  system,
}: {
  locale: Locale;
  system: ExternalSystem;
}) {
  return (
    <div className="grid gap-4">
      <ul className="ui-section-desc space-y-2">
        {(system.credentials ?? []).map((credential, index) => (
          <li key={`${system.id}-${index}`}>
            {credential.credentialType ?? "—"}
            {" · "}
            {credential.active ? t(locale, "admin.active") : t(locale, "status.RETIRED")}
            {" · "}
            {formatDate(credential.validFrom, locale)}
            {" – "}
            {formatDate(credential.validTo, locale)}
          </li>
        ))}
      </ul>
      <MutationForm
        action={upsertProviderCredentialAction.bind(null, system.id)}
        locale={locale}
      >
        <FormGrid className={MODAL_FORM_GRID_CLASS}>
          <FormGridItem span={6}>
            <TextField
              label={t(locale, "admin.credentialType")}
              name="credentialType"
              defaultValue="api_key"
              required
              autoComplete="off"
            />
          </FormGridItem>
          <FormGridItem span={6}>
            <TextField
              label={t(locale, "admin.secretRef")}
              name="secretRef"
              required
              autoComplete="off"
              className="font-mono"
            />
          </FormGridItem>
          <FormGridItem span={6}>
            <Field label={t(locale, "reference.effectiveFrom")}>
              <DateField locale={locale} mode="datetime" name="validFrom" />
            </Field>
          </FormGridItem>
          <FormGridItem span={6}>
            <Field label={t(locale, "reference.effectiveTo")}>
              <DateField locale={locale} mode="datetime" name="validTo" />
            </Field>
          </FormGridItem>
          <FormGridRow>
            <SwitchField
              name="active"
              label={t(locale, "admin.active")}
              defaultChecked
            />
          </FormGridRow>
          <FormGridRow className="flex justify-end">
            <SubmitButton locale={locale}>{t(locale, "admin.credentials")}</SubmitButton>
          </FormGridRow>
        </FormGrid>
      </MutationForm>
    </div>
  );
}
