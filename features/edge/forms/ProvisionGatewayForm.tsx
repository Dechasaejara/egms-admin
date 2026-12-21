import type { Facility } from "@/lib/api/types";
import { provisionGatewayAction } from "@/lib/actions/operations";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function ProvisionGatewayForm({
  locale,
  organizationId,
  facilities,
}: {
  locale: Locale;
  organizationId: string;
  facilities: Facility[];
}) {
  return (
    <MutationForm action={provisionGatewayAction} locale={locale} className="grid gap-4">
      <input type="hidden" name="organizationId" value={organizationId} />
      <DropdownField
        locale={locale}
        label={t(locale, "common.facility")}
        name="facilityId"
        required
        options={facilities.map((facility) => ({
          value: facility.id,
          label: facility.nameEn,
          searchText: `${facility.nameEn} ${facility.nameAm ?? ""}`,
        }))}
      />
      <TextField
        label={t(locale, "ops.gatewayCode")}
        name="gatewayCode"
        required
        className="font-mono"
      />
      <TextField
        label={t(locale, "ops.hardwareSerial")}
        name="hardwareSerial"
        required
      />
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.provisionGateway")}
      </SubmitButton>
    </MutationForm>
  );
}
