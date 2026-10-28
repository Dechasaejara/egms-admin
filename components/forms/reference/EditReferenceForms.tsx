import type { ReactNode } from "react";
import { updateReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

function EditFormShell({
  locale,
  resource,
  item,
  modal = false,
  children,
}: {
  locale: Locale;
  resource: Parameters<typeof updateReferenceAction>[0];
  item: AdminReferenceRow;
  modal?: boolean;
  children: ReactNode;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <MutationForm
      action={updateReferenceAction.bind(null, resource, item.id)}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid"}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" value={item.code} readOnly disabled />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        defaultValue={item.status ?? "ACTIVE"}
        options={STATUS_OPTIONS}
      />
      {children}
      <Field label={t(locale, "reference.effectiveFrom")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="effectiveFrom"
          defaultValue={item.effectiveFrom ? item.effectiveFrom.slice(0, 16) : undefined}
        />
      </Field>
      <Field label={t(locale, "reference.effectiveTo")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="effectiveTo"
          defaultValue={item.effectiveTo ? item.effectiveTo.slice(0, 16) : undefined}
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

export function EditLanguageForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  return (
    <EditFormShell locale={locale} resource="languages" item={item} modal={modal}>
      <Field label={t(locale, "common.name")}>
        <input
          className="field"
          name="name"
          defaultValue={item.name ?? item.nameEn ?? ""}
          required
        />
      </Field>
      <Field label={t(locale, "reference.nativeName")}>
        <input
          className="field"
          name="nativeName"
          defaultValue={item.nativeName ?? item.nameAm ?? ""}
        />
      </Field>
    </EditFormShell>
  );
}

export function EditRegionForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="regions" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
    </EditFormShell>
  );
}

export function EditPortForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="ports" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
    </EditFormShell>
  );
}

export function EditZoneForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="zones" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
    </EditFormShell>
  );
}

export function EditWoredaForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="woredas" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
    </EditFormShell>
  );
}

export function EditKebeleForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="kebeles" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
    </EditFormShell>
  );
}

export function EditUnitForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="units-of-measure" item={item} modal={modal}>
      <Field label={t(locale, "reference.symbol")}>
        <input className="field" name="symbol" defaultValue={item.symbol ?? ""} />
      </Field>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
      <Field label={t(locale, "reference.decimalScale")}>
        <input
          className="field"
          name="decimalScale"
          type="number"
          min={0}
          defaultValue={item.decimalScale ?? ""}
        />
      </Field>
    </EditFormShell>
  );
}

export function EditMarkingTypeForm({
  locale,
  item,
  modal = false,
}: {
  locale: Locale;
  item: AdminReferenceRow;
  modal?: boolean;
}) {
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";

  return (
    <EditFormShell locale={locale} resource="marking-types" item={item} modal={modal}>
      <div className={span2}>
        <BilingualField
          locale={locale}
          enName="nameEn"
          amName="nameAm"
          enDefault={item.nameEn || item.name}
          amDefault={item.nameAm || item.nativeName}
        />
      </div>
      <Field label={t(locale, "common.descriptionEn")}>
        <input
          className="field"
          name="descriptionEn"
          defaultValue={item.descriptionEn ?? ""}
        />
      </Field>
      <Field label={t(locale, "common.descriptionAm")}>
        <input
          className="field"
          name="descriptionAm"
          defaultValue={item.descriptionAm ?? ""}
        />
      </Field>
    </EditFormShell>
  );
}
