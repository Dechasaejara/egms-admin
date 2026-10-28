import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { SwitchField } from "@/components/ui/SwitchField";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

export function ReferenceCodeField({ locale }: { locale: Locale }) {
  return (
    <Field label={t(locale, "common.code")}>
      <input className="field font-mono" name="code" required autoComplete="off" />
    </Field>
  );
}

export function ReferenceEffectiveFields({ locale }: { locale: Locale }) {
  return (
    <>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        defaultValue="ACTIVE"
        options={STATUS_OPTIONS.map((option) => ({
          value: option.value,
          label: t(locale, `status.${option.value}`),
        }))}
      />
      <Field label={t(locale, "reference.effectiveFrom")}>
        <DateField locale={locale} mode="datetime" name="effectiveFrom" />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <DateField locale={locale} mode="datetime" name="effectiveTo" />
      </Field>
    </>
  );
}

export function ReferenceBilingualNames({
  locale,
  spanClassName = "sm:col-span-2",
}: {
  locale: Locale;
  spanClassName?: string;
}) {
  return (
    <div className={spanClassName}>
      <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
    </div>
  );
}

export function ReferenceLanguageFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "reference.nativeName")}>
        <input className="field" name="nativeName" autoComplete="off" />
      </Field>
      <SwitchField
        name="isPublic"
        label={t(locale, "reference.isPublic")}
        defaultChecked
        className="sm:col-span-2"
      />
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}

export function ReferenceRegionFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <ReferenceBilingualNames locale={locale} />
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}

export function ReferenceUnitFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <Field label={t(locale, "reference.symbol")}>
        <input className="field" name="symbol" autoComplete="off" />
      </Field>
      <ReferenceBilingualNames locale={locale} />
      <Field label={t(locale, "reference.decimalScale")}>
        <input className="field" name="decimalScale" type="number" min={0} step={1} />
      </Field>
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}

export function ReferenceMarkingTypeFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <ReferenceBilingualNames locale={locale} />
      <Field label={t(locale, "common.descriptionEn")}>
        <input className="field" name="descriptionEn" autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input className="field" name="descriptionAm" autoComplete="off" />
      </Field>
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}

export function ReferenceCategoryFields({
  locale,
  categories,
}: {
  locale: Locale;
  categories?: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <DropdownField
        label={t(locale, "reference.parent")}
        locale={locale}
        name="parentId"
        placeholder={t(locale, "common.optional")}
        options={
          categories?.ok
            ? categories.data.map((item) => ({
                value: item.id,
                label: geoLabel(
                  { nameEn: item.nameEn || item.code, nameAm: item.nameAm },
                  locale,
                ),
              }))
            : []
        }
      />
      <ReferenceBilingualNames locale={locale} />
      <Field label={t(locale, "common.descriptionEn")}>
        <input className="field" name="descriptionEn" autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input className="field" name="descriptionAm" autoComplete="off" />
      </Field>
      <SwitchField
        name="isExciseable"
        label={t(locale, "reference.exciseable")}
        className="sm:col-span-2"
      />
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}
