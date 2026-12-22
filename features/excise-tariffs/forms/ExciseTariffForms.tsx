import {
  createExciseTariffAction,
  updateExciseTariffAction,
} from "@/features/excise-tariffs/actions";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { referenceRowName } from "@/features/reference/reference-display";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { EXCISE_TARIFF_STATUSES } from "@/features/excise-tariffs/schemas";

export function CreateExciseTariffForm({
  locale,
  categories,
  modal = false,
}: {
  locale: Locale;
  categories: AdminReferenceRow[];
  modal?: boolean;
}) {
  return (
    <MutationForm action={createExciseTariffAction} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "nav.categories")}
            locale={locale}
            name="goodsCategoryId"
            required
            searchable
            options={categories.map((category) => {
              const name = referenceRowName(category);
              return {
                value: category.id,
                label: [
                  category.code ?? category.id.slice(0, 8),
                  localizedLabel(locale, name.en, name.am),
                ]
                  .filter((part) => part && part !== "—")
                  .join(" · "),
                searchText: [category.code, name.en, name.am].filter(Boolean).join(" "),
              };
            })}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "catalog.exciseRate")}
            name="rate"
            type="number"
            min={0}
            max={1}
            step={0.01}
            required
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveFrom")}>
            <DateField locale={locale} mode="datetime" name="effectiveFrom" />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveTo")}>
            <DateField locale={locale} mode="datetime" name="effectiveTo" />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue="ACTIVE"
            options={EXCISE_TARIFF_STATUSES.map((status) => ({
              value: status,
              label: t(locale, `status.${status}`),
            }))}
          />
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "common.save")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}

export function EditExciseTariffForm({
  locale,
  tariff,
  modal = false,
}: {
  locale: Locale;
  tariff: {
    id: string;
    rate: number;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    status?: string | null;
    goodsCategory?: { nameEn?: string | null; nameAm?: string | null; code?: string | null };
  };
  modal?: boolean;
}) {
  const toLocalInput = (value?: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().slice(0, 16);
  };

  return (
    <MutationForm action={updateExciseTariffAction.bind(null, tariff.id)} locale={locale}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <Field label={t(locale, "nav.categories")}>
            <div className="agency-input agency-input--md flex min-h-[var(--touch)] items-center px-3">
              <BilingualName
                en={tariff.goodsCategory?.nameEn ?? tariff.goodsCategory?.code}
                am={tariff.goodsCategory?.nameAm}
                locale={locale}
              />
            </div>
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "catalog.exciseRate")}
            name="rate"
            type="number"
            min={0}
            max={1}
            step={0.01}
            defaultValue={tariff.rate}
            required
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveFrom")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveFrom"
              defaultValue={toLocalInput(tariff.effectiveFrom)}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveTo")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveTo"
              defaultValue={toLocalInput(tariff.effectiveTo)}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue={tariff.status ?? "ACTIVE"}
            options={EXCISE_TARIFF_STATUSES.map((status) => ({
              value: status,
              label: t(locale, `status.${status}`),
            }))}
          />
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
