import type { EdgeGateway, Facility } from "@/lib/api/types";
import { registerEdgeDeviceAction } from "@/lib/actions/operations";
import { EDGE_DEVICE_TYPES } from "@/features/edge/schemas";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function RegisterEdgeDeviceForm({
  locale,
  organizationId,
  facilities,
  gateways,
}: {
  locale: Locale;
  organizationId: string;
  facilities: Facility[];
  gateways: EdgeGateway[];
}) {
  return (
    <MutationForm action={registerEdgeDeviceAction} locale={locale} className="grid gap-4">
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
        label={t(locale, "ops.deviceCode")}
        name="deviceCode"
        required
        className="font-mono"
      />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.deviceType")}
        name="type"
        required
        options={EDGE_DEVICE_TYPES.map((type) => ({ value: type, label: type }))}
      />
      {gateways.length > 0 ? (
        <DropdownField
          locale={locale}
          label={t(locale, "ops.edgeGatewayOptional")}
          name="edgeGatewayId"
          options={[
            { value: "", label: t(locale, "common.none") },
            ...gateways.map((gateway) => ({
              value: gateway.id,
              label: gateway.gatewayCode ?? gateway.id.slice(0, 8),
            })),
          ]}
          searchable={false}
        />
      ) : null}
      <TextField
        label={t(locale, "ops.productionLineIdOptional")}
        name="productionLineId"
        className="font-mono"
      />
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.registerDevice")}
      </SubmitButton>
    </MutationForm>
  );
}
