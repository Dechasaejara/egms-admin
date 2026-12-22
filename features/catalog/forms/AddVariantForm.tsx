import { addVariantAction } from "@/features/catalog/actions";
import { BilingualField } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function AddVariantForm({
  locale,
  productId,
}: {
  locale: Locale;
  productId: string;
}) {
  return (
    <MutationForm
      action={addVariantAction.bind(null, productId)}
      locale={locale}
      className="page-form-grid"
    >
      <TextField label={t(locale, "common.code")} name="code" required />
      <div className="page-form-grid-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <SubmitButton locale={locale} variant="ghost" className="page-form-grid-span-2 sm:w-fit">
        {t(locale, "catalog.addVariant")}
      </SubmitButton>
    </MutationForm>
  );
}
