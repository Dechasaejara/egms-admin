import { reclassifyPrinterAction } from "@/lib/actions/operations";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { t, type Locale } from "@/lib/i18n";

export function ReclassifyPrinterForm({
  locale,
  deviceId,
  printerClass,
  aside = false,
}: {
  locale: Locale;
  deviceId: string;
  printerClass?: string | null;
  aside?: boolean;
}) {
  return (
    <MutationForm
      action={reclassifyPrinterAction}
      locale={locale}
      className={aside ? lifecycleFormClass : "grid gap-4 sm:grid-cols-2"}
    >
      <input type="hidden" name="deviceId" value={deviceId} />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.printerClass")}
        name="printerClass"
        required
        defaultValue={printerClass ?? undefined}
        options={[
          { value: "LINE", label: "LINE" },
          { value: "HANDHELD", label: "HANDHELD" },
        ]}
      />
      <SubmitButton locale={locale} className={aside ? undefined : "w-full sm:col-span-2 sm:ml-auto sm:w-auto"}>
        {t(locale, "ops.reclassify")}
      </SubmitButton>
    </MutationForm>
  );
}
