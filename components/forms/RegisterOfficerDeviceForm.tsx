import { registerOfficerDeviceAction } from "@/lib/actions/officer-devices";
import type { AuthUser } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function RegisterOfficerDeviceForm({
  locale,
  officers,
  officerId,
  modal = true,
}: {
  locale: Locale;
  officers: AuthUser[];
  officerId?: string;
  modal?: boolean;
}) {
  return (
    <MutationForm
      action={registerOfficerDeviceAction}
      locale={locale}
      refreshOnSettle
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      {officerId ? (
        <input type="hidden" name="officerId" value={officerId} />
      ) : (
        <DropdownField
          locale={locale}
          label={t(locale, "officerDevices.fieldOfficer")}
          name="officerId"
          required
          options={officers.map((officer) => ({
            value: officer.id,
            label: displayName(officer),
            searchText: [officer.username, officer.email, displayName(officer)].join(" "),
          }))}
        />
      )}
      <Field label={t(locale, "officerDevices.deviceCode")}>
        <input className="field font-mono" name="deviceCode" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "officerDevices.displayName")}>
        <input className="field" name="displayName" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "officerDevices.manufacturerSerial")}>
        <input className="field font-mono" name="manufacturerSerial" autoComplete="off" />
      </Field>
      <SubmitButton locale={locale} className="w-full sm:col-span-2 sm:ml-auto sm:w-auto">
        {t(locale, "officerDevices.registerReader")}
      </SubmitButton>
    </MutationForm>
  );
}
