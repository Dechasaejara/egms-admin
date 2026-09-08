import { createProductionRunAction } from "@/lib/actions/production-runs";
import type { Product } from "@/lib/api/types";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductionRunForm({
  locale,
  facilityId,
  lineId,
  products,
  modal = true,
  disabled = false,
}: {
  locale: Locale;
  facilityId: string;
  lineId: string;
  products: Product[];
  modal?: boolean;
  disabled?: boolean;
}) {
  return (
    <MutationForm
      action={createProductionRunAction.bind(null, facilityId, lineId)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "common.product")}
        locale={locale}
        name="productId"
        required
        disabled={disabled || products.length === 0}
        placeholder={t(locale, "common.selectProduct")}
        options={products.map((product) => ({
          value: product.id,
          label: localizedLabel(locale, product.nameEn, product.nameAm, product.id.slice(0, 8)),
        }))}
      />
      <Field label={t(locale, "productionRuns.plannedQuantity")}>
        <input
          className="field"
          name="plannedQuantity"
          type="number"
          min={1}
          step={1}
          required
          disabled={disabled}
        />
      </Field>
      {disabled ? (
        <p className="text-sm text-ink-soft sm:col-span-2">
          {t(locale, "productionRuns.lineNotActive")}
        </p>
      ) : products.length === 0 ? (
        <p className="text-sm text-ink-soft sm:col-span-2">
          {t(locale, "productionRuns.noActiveProducts")}
        </p>
      ) : (
        <SubmitButton
          locale={locale}
          className={
            modal
              ? "col-span-full w-full sm:ml-auto sm:w-auto"
              : "page-form-grid-span-2 w-full sm:w-fit"
          }
        >
          {t(locale, "productionRuns.add")}
        </SubmitButton>
      )}
    </MutationForm>
  );
}

export function productionRunProductLabel(
  locale: Locale,
  run: {
    product?: Pick<Product, "id" | "nameEn" | "nameAm">;
    productId: string;
  },
) {
  if (run.product) {
    return (
      <BilingualName
        en={run.product.nameEn}
        am={run.product.nameAm}
        locale={locale}
      />
    );
  }
  return run.productId.slice(0, 8);
}
