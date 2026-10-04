import type { ReactNode } from "react";
import { createReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import {
  ReferenceCategoryFields,
  ReferenceEffectiveFields,
  ReferenceLanguageFields,
  ReferenceMarkingTypeFields,
  ReferenceRegionFields,
  ReferenceUnitFields,
} from "@/components/forms/reference/ReferenceFieldGroups";
import { DropdownField } from "@/components/ui/Dropdown";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function ParentSelect({
  locale,
  name,
  options,
  defaultValue,
}: {
  locale: Locale;
  name: string;
  options: QueryResult<AdminReferenceRow[]>;
  defaultValue?: string;
}) {
  return (
    <DropdownField
      label={t(locale, "reference.parent")}
      locale={locale}
      name={name}
      required
      placeholder={t(locale, "common.select")}
      defaultValue={defaultValue}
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

export function CreateLanguageForm({ locale, modal = false }: { locale: Locale; modal?: boolean }) {
  return (
    <CreateFormShell locale={locale} resource="languages" modal={modal}>
      <ReferenceLanguageFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateRegionForm({ locale, modal = false }: { locale: Locale; modal?: boolean }) {
  return (
    <CreateFormShell locale={locale} resource="regions" modal={modal}>
      <ReferenceRegionFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreatePortForm({ locale, modal = false }: { locale: Locale; modal?: boolean }) {
  return (
    <CreateFormShell locale={locale} resource="ports" modal={modal}>
      <ReferenceRegionFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateZoneForm({
  locale,
  regions,
  modal = false,
  defaultRegionId,
}: {
  locale: Locale;
  regions: QueryResult<AdminReferenceRow[]>;
  modal?: boolean;
  defaultRegionId?: string;
}) {
  return (
    <CreateFormShell locale={locale} resource="zones" modal={modal}>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      {defaultRegionId ? (
        <input type="hidden" name="regionId" value={defaultRegionId} />
      ) : (
        <ParentSelect locale={locale} name="regionId" options={regions} />
      )}
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <ReferenceEffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateWoredaForm({
  locale,
  zones,
  modal = false,
  defaultZoneId,
}: {
  locale: Locale;
  zones: QueryResult<AdminReferenceRow[]>;
  modal?: boolean;
  defaultZoneId?: string;
}) {
  return (
    <CreateFormShell locale={locale} resource="woredas" modal={modal}>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      {defaultZoneId ? (
        <input type="hidden" name="zoneId" value={defaultZoneId} />
      ) : (
        <ParentSelect locale={locale} name="zoneId" options={zones} />
      )}
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <ReferenceEffectiveFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateKebeleForm({
  locale,
  woredas,
  modal = false,
  defaultWoredaId,
}: {
  locale: Locale;
  woredas: QueryResult<AdminReferenceRow[]>;
  modal?: boolean;
  defaultWoredaId?: string;
}) {
  return (
    <CreateFormShell locale={locale} resource="kebeles" modal={modal}>
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      {defaultWoredaId ? (
        <input type="hidden" name="woredaId" value={defaultWoredaId} />
      ) : (
        <ParentSelect locale={locale} name="woredaId" options={woredas} />
      )}
      <div className="sm:col-span-2">
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </div>
      <ReferenceEffectiveFields locale={locale} />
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
      <ReferenceCategoryFields locale={locale} categories={categories} />
    </CreateFormShell>
  );
}

export function CreateUnitForm({ locale, modal = false }: { locale: Locale; modal?: boolean }) {
  return (
    <CreateFormShell locale={locale} resource="units-of-measure" modal={modal}>
      <ReferenceUnitFields locale={locale} />
    </CreateFormShell>
  );
}

export function CreateMarkingTypeForm({
  locale,
  modal = false,
}: {
  locale: Locale;
  modal?: boolean;
}) {
  return (
    <CreateFormShell locale={locale} resource="marking-types" modal={modal}>
      <ReferenceMarkingTypeFields locale={locale} />
    </CreateFormShell>
  );
}
