import { updateProductAction } from "@/lib/actions/products";
import type { Product } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateProductAction.bind(null, product.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={product.nameEn}
          amDefault={product.nameAm}
          required
        />
      </div>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="brandNameEn"
          amName="brandNameAm"
          kind="brand"
          enDefault={product.brandNameEn}
          amDefault={product.brandNameAm}
        />
      </div>
      <Field label={t(locale, "common.descriptionEn")}>
        <input
          className="field"
          name="descriptionEn"
          defaultValue={product.descriptionEn ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input
          className="field"
          name="descriptionAm"
          defaultValue={product.descriptionAm ?? ""}
        />
      </Field>
      <SubmitButton
        locale={locale}
        className={
          modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} sm:w-fit`
        }
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
