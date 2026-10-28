import { createExciseTariffAction, updateExciseTariffAction } from "@/lib/actions/excise-tariffs";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualName, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { referenceRowName } from "@/components/reference/reference-display";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function CreateExciseTariffForm({
  locale,
  categories,
  modal = false,
}: {
  locale: Locale;
  categories: AdminReferenceRow[];
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={createExciseTariffAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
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
            keywords: [category.code, name.en, name.am].filter(Boolean).join(" "),
          };
        })}
      />
      <Field label={t(locale, "catalog.exciseRate")}>
        <input
          className="field"
          name="rate"
          type="number"
          min={0}
          max={1}
          step={0.01}
          required
        />
      </Field>
      <Field label={t(locale, "reference.effectiveFrom")}>
        <DateField locale={locale} mode="datetime" name="effectiveFrom" />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <DateField locale={locale} mode="datetime" name="effectiveTo" />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        defaultValue="ACTIVE"
        options={[
          { value: "ACTIVE", label: t(locale, "status.ACTIVE") },
          { value: "INACTIVE", label: t(locale, "status.INACTIVE") },
        ]}
      />
      <SubmitButton
        locale={locale}
        className={modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`}
      >
        {t(locale, "common.save")}
      </SubmitButton>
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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const toLocalInput = (value?: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().slice(0, 16);
  };

  return (
    <MutationForm
      action={updateExciseTariffAction.bind(null, tariff.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "nav.categories")}>
        <div className="field flex min-h-[var(--touch)] items-center bg-surface-soft">
          <BilingualName
            en={tariff.goodsCategory?.nameEn ?? tariff.goodsCategory?.code}
            am={tariff.goodsCategory?.nameAm}
            locale={locale}
          />
        </div>
      </Field>
      <Field label={t(locale, "catalog.exciseRate")}>
        <input
          className="field"
          name="rate"
          type="number"
          min={0}
          max={1}
          step={0.01}
          defaultValue={tariff.rate}
          required
        />
      </Field>
      <Field label={t(locale, "reference.effectiveFrom")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="effectiveFrom"
          defaultValue={toLocalInput(tariff.effectiveFrom)}
        />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="effectiveTo"
          defaultValue={toLocalInput(tariff.effectiveTo)}
        />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        defaultValue={tariff.status ?? "ACTIVE"}
        options={[
          { value: "ACTIVE", label: t(locale, "status.ACTIVE") },
          { value: "INACTIVE", label: t(locale, "status.INACTIVE") },
        ]}
      />
      <SubmitButton
        locale={locale}
        className={modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`}
      >
        {t(locale, "common.update")}
      </SubmitButton>
    </MutationForm>
  );
}
