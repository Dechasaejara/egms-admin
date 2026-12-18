import { updateProductAction } from "@/lib/actions/products";
import type { Product } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function EditProductForm({
  locale,
  product,
  modal = false,
}: {
  locale: Locale;
  product: Product;
  modal?: boolean;
}) {
  return (
    <MutationForm action={updateProductAction.bind(null, product.id)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="nameEn"
            amName="nameAm"
            enDefault={product.nameEn}
            amDefault={product.nameAm}
            required
          />
        </FormGridRow>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="brandNameEn"
            amName="brandNameAm"
            kind="brand"
            enDefault={product.brandNameEn}
            amDefault={product.brandNameAm}
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.descriptionEn")}>
            <input
              className="field"
              name="descriptionEn"
              defaultValue={product.descriptionEn ?? ""}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.descriptionAm")}>
            <input
              className="field"
              name="descriptionAm"
              defaultValue={product.descriptionAm ?? ""}
            />
          </Field>
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}