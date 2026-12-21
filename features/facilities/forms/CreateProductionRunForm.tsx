import { createProductionRunAction } from "@/lib/actions/production-runs";
import type { Product } from "@/lib/api/types";
import { BilingualName } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
    <MutationForm action={createProductionRunAction.bind(null, facilityId, lineId)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "productionRuns.plannedQuantity")}
            name="plannedQuantity"
            type="number"
            min={1}
            step={1}
            required
            disabled={disabled}
          />
        </FormGridItem>
        {disabled ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">{t(locale, "productionRuns.lineNotActive")}</p>
          </FormGridRow>
        ) : products.length === 0 ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">{t(locale, "productionRuns.noActiveProducts")}</p>
          </FormGridRow>
        ) : (
          <FormGridRow className={modal ? "flex justify-end" : undefined}>
            <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
              {t(locale, "productionRuns.add")}
            </SubmitButton>
          </FormGridRow>
        )}
      </FormGrid>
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
