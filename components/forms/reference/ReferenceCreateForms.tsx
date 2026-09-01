import type { ReactNode } from "react";
import { createReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

function EffectiveFields({ locale }: { locale: Locale }) {
  return (
    <>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        searchable={false}
        clearable={false}
        defaultValue="ACTIVE"
        options={STATUS_OPTIONS}
      />
      <Field label={t(locale, "reference.effectiveFrom")}>
        <input className="field" type="datetime-local" name="effectiveFrom" />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <input className="field" type="datetime-local" name="effectiveTo" />
      </Field>
    </>
  );
}

function ParentSelect({
  locale,
  name,
  options,
}: {
  locale: Locale;
  name: string;
  options: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <DropdownField
      label={t(locale, "reference.parent")}
      locale={locale}
      name={name}
      required
      placeholder={t(locale, "common.select")}
      options={
        options.ok
          ? options.data.map((item) => ({
              value: item.id,
              label: geoLabel(
                {
                  nameEn: item.nameEn || item.name || item.code,
                  nameAm: item.nameAm || item.nativeName,
                },
                locale,
              ),
            }))
          : []
      }
    />
  );
}

function CreateFormShell({
  locale,
  resource,
  modal = false,
  children,
}: {
  locale: Locale;
  resource: Parameters<typeof createReferenceAction>[0];
  modal?: boolean;
  children: ReactNode;
}) {
  return (
    <MutationForm
      action={createReferenceAction.bind(null, resource)}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      {children}
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
      </div>
    </MutationForm>
  );
}

export function CreateLanguageForm({ locale }: { locale: Locale }) {
  return (
    <CreateFormShell locale={locale} resource="languages">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "reference.nativeName")}>
        <input className="field" name="nativeName" autoComplete="off" />
      </Field>
      <label className="flex min-h-[var(--touch)] items-center gap-3">
        <input type="checkbox" name="isPublic" defaultChecked />
        <span>{t(locale, "reference.isPublic")}</span>
      </label>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateRegionForm({ locale }: { locale: Locale }) {
  return (
    <CreateFormShell locale={locale} resource="regions">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateZoneForm({
  locale,
  regions,
}: {
  locale: Locale;
  regions: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <CreateFormShell locale={locale} resource="zones">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <ParentSelect locale={locale} name="regionId" options={regions} />
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateWoredaForm({
  locale,
  zones,
}: {
  locale: Locale;
  zones: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <CreateFormShell locale={locale} resource="woredas">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <ParentSelect locale={locale} name="zoneId" options={zones} />
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateKebeleForm({
  locale,
  woredas,
}: {
  locale: Locale;
  woredas: QueryResult<AdminReferenceRow[]>;
}) {
  return (
    <CreateFormShell locale={locale} resource="kebeles">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <ParentSelect locale={locale} name="woredaId" options={woredas} />
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateCategoryForm({
  locale,
  categories,
  modal = false,
}: {
  locale: Locale;
  categories: QueryResult<AdminReferenceRow[]>;
  modal?: boolean;
}) {
  return (
    <CreateFormShell locale={locale} resource="goods-categories" modal={modal}>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <DropdownField
        label={t(locale, "reference.parent")}
        locale={locale}
        name="parentId"
        placeholder={t(locale, "common.optional")}
        options={
          categories.ok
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
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <Field label={t(locale, "common.descriptionEn")}>
        <input className="field" name="descriptionEn" autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input className="field" name="descriptionAm" autoComplete="off" />
      </Field>
      <label className="flex min-h-[var(--touch)] items-center gap-3">
        <input type="checkbox" name="isExciseable" />
        <span>{t(locale, "reference.exciseable")}</span>
      </label>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateUnitForm({ locale }: { locale: Locale }) {
  return (
    <CreateFormShell locale={locale} resource="units-of-measure">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "reference.symbol")}>
        <input className="field" name="symbol" autoComplete="off" />
      </Field>
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <Field label={t(locale, "reference.decimalScale")}>
        <input className="field" name="decimalScale" type="number" min={0} />
      </Field>
      <EffectiveFields locale={locale} />
    </CreateFormShell>
  );
}
