import { reclassifyPrinterAction } from "@/lib/actions/operations";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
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
  const fields = (
    <>
      <input type="hidden" name="deviceId" value={deviceId} />
      {aside ? (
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
      ) : (
        <FormGridItem span={6}>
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
        </FormGridItem>
      )}
      {aside ? (
        <SubmitButton locale={locale}>{t(locale, "ops.reclassify")}</SubmitButton>
      ) : (
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale} className="w-full sm:w-auto">
            {t(locale, "ops.reclassify")}
          </SubmitButton>
        </FormGridRow>
      )}
    </>
  );

  return (
    <MutationForm
      action={reclassifyPrinterAction}
      locale={locale}
      className={aside ? lifecycleFormClass : undefined}
    >
      {aside ? fields : <FormGrid className={MODAL_FORM_GRID_CLASS}>{fields}</FormGrid>}
    </MutationForm>
  );
}