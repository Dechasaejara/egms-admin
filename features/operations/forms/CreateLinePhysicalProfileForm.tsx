import { createLinePhysicalProfileAction } from "@/lib/actions/operations";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { linePrinterDropdownOptions } from "@/lib/line-printers";
import { t, type Locale } from "@/lib/i18n";

export function CreateLinePhysicalProfileForm({
  locale,
  productionLineId,
  facilityId,
  linePrinters,
}: {
  locale: Locale;
  productionLineId: string;
  facilityId: string;
  linePrinters: DeviceMonitorRow[];
}) {
  const lineOnly = linePrinters.filter(
    (row) => (row.printerClass ?? "LINE") === "LINE" || row.type === "PRINTER",
  );
  const options = linePrinterDropdownOptions(lineOnly);
  const hasChoice = options.length > 0;

  return (
    <MutationForm
      action={createLinePhysicalProfileAction.bind(null, productionLineId, facilityId)}
      locale={locale}
      className="grid gap-3 sm:grid-cols-2"
    >
      <DropdownField
        locale={locale}
        label={t(locale, "ops.factoryDeviceId")}
        name="deviceId"
        required={hasChoice}
        disabled={!hasChoice}
        placeholder={hasChoice ? undefined : t(locale, "ops.noLinePrinters")}
        options={options}
        className="sm:col-span-2"
      />
      <Field label={t(locale, "ops.pitchMm")}>
        <input
          className="field"
          name="pitchMm"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue="0.25"
        />
      </Field>
      <Field label={t(locale, "ops.speedMPerMin")}>
        <input
          className="field"
          name="speedMPerMin"
          type="number"
          step="1"
          min="0"
          required
          defaultValue="40"
        />
      </Field>
      <SubmitButton
        locale={locale}
        disabled={!hasChoice}
        className="sm:col-span-2 sm:ml-auto sm:w-auto"
      >
        {t(locale, "ops.createPhysicalProfile")}
      </SubmitButton>
    </MutationForm>
  );
}
