import { registerOfficerDeviceAction } from "@/features/officer-devices/actions";
import type { AuthUser } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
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
      className={modalFormShellClass(modal, !modal)}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        {officerId ? (
          <input type="hidden" name="officerId" value={officerId} />
        ) : (
          <FormGridRow>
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
          </FormGridRow>
        )}
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "officerDevices.deviceCode")}
            name="deviceCode"
            required
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "officerDevices.displayName")}
            name="displayName"
            required
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "officerDevices.manufacturerSerial")}
            name="manufacturerSerial"
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale} className="w-full sm:w-auto">
            {t(locale, "officerDevices.registerReader")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
