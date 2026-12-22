import { addPackagingAction } from "@/features/catalog/actions";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import { packagingLevelOptions } from "@/lib/product-packaging";

export function AddPackagingForm({
  locale,
  productId,
}: {
  locale: Locale;
  productId: string;
}) {
  return (
    <MutationForm
      action={addPackagingAction.bind(null, productId)}
      locale={locale}
      className="page-form-grid"
    >
      <DropdownField
        label={t(locale, "catalog.packLevel")}
        locale={locale}
        name="level"
        required
        defaultValue="UNIT"
        options={packagingLevelOptions(locale)}
      />
      <TextField label={t(locale, "common.code")} name="code" required />
      <TextField
        label={t(locale, "catalog.unitsPerParent")}
        name="unitsPerParent"
        type="number"
      />
      <SubmitButton locale={locale} variant="ghost" className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "catalog.addPackaging")}
      </SubmitButton>
    </MutationForm>
  );
}
