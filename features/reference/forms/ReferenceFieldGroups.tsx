import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { FormGridItem, FormGridRow } from "@/components/ui/FormGrid";
import { SwitchField } from "@/components/ui/SwitchField";
import { TextField } from "@/components/ui/TextField";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { RECORD_STATUSES } from "@/lib/api/types";

const STATUS_OPTIONS = RECORD_STATUSES.map((value) => ({ value, label: value }));

export function ReferenceCodeField({ locale }: { locale: Locale }) {
  return (
    <FormGridItem span={6}>
      <TextField
        label={t(locale, "common.code")}
        name="code"
        required
        autoComplete="off"
        className="font-mono"
      />
    </FormGridItem>
  );
}

export function ReferenceEffectiveFields({ locale }: { locale: Locale }) {
  return (
    <>
      <FormGridItem span={6}>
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
    </>
  );
}

export function ReferenceBilingualNames({ locale }: { locale: Locale }) {
  return (
    <FormGridRow>
      <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
    </FormGridRow>
  );
}

export function ReferenceLanguageFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.name")}
          name="name"
          required
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "reference.nativeName")}
          name="nativeName"
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridRow>
        <SwitchField
          name="isPublic"
          label={t(locale, "reference.isPublic")}
          defaultChecked
        />
      </FormGridRow>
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
      <FormGridItem span={6}>
        <TextField label={t(locale, "reference.symbol")} name="symbol" autoComplete="off" />
      </FormGridItem>
      <ReferenceBilingualNames locale={locale} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "reference.decimalScale")}
          name="decimalScale"
          type="number"
          min={0}
          step={1}
        />
      </FormGridItem>
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}

export function ReferenceMarkingTypeFields({ locale }: { locale: Locale }) {
  return (
    <>
      <ReferenceCodeField locale={locale} />
      <ReferenceBilingualNames locale={locale} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionEn")}
          name="descriptionEn"
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionAm")}
          name="descriptionAm"
          autoComplete="off"
        />
      </FormGridItem>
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
      <FormGridItem span={6}>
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
      </FormGridItem>
      <ReferenceBilingualNames locale={locale} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionEn")}
          name="descriptionEn"
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionAm")}
          name="descriptionAm"
          autoComplete="off"
        />
      </FormGridItem>
      <FormGridRow>
        <SwitchField name="isExciseable" label={t(locale, "reference.exciseable")} />
      </FormGridRow>
      <ReferenceEffectiveFields locale={locale} />
    </>
  );
}
