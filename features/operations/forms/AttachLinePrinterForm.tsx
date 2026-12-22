import { attachLinePrinterAction } from "@/lib/actions/operations";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { linePrinterDropdownOptions } from "@/lib/line-printers";
import { t, type Locale } from "@/lib/i18n";

export function AttachLinePrinterForm({
  locale,
  productionLineId,
  facilityId,
  candidates,
}: {
  locale: Locale;
  productionLineId: string;
  facilityId: string;
  candidates: DeviceMonitorRow[];
}) {
  const options = linePrinterDropdownOptions(candidates);
  const hasChoice = options.length > 0;

  return (
    <MutationForm
      action={attachLinePrinterAction.bind(null, productionLineId, facilityId)}
      locale={locale}
      className="grid gap-3"
    >
      <DropdownField
        locale={locale}
        label={t(locale, "ops.factoryDeviceId")}
        name="deviceId"
        required={hasChoice}
        disabled={!hasChoice}
        placeholder={hasChoice ? undefined : t(locale, "ops.noAttachablePrinters")}
        options={options}
      />
      <SubmitButton locale={locale} disabled={!hasChoice}>
        {t(locale, "ops.attachPrinter")}
      </SubmitButton>
    </MutationForm>
  );
}
