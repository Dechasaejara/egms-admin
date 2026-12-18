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
import { BilingualField, geoLabel } from "@/components/ui/Bilingual";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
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
    <FormGridItem span={6}>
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
    </FormGridItem>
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
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        {children}
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "reference.create")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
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
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.code")}
          name="code"
          required
          autoComplete="off"
          className="font-mono"
        />
      </FormGridItem>
      {defaultRegionId ? (
        <input type="hidden" name="regionId" value={defaultRegionId} />
      ) : (
        <ParentSelect locale={locale} name="regionId" options={regions} />
      )}
      <FormGridRow>
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </FormGridRow>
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
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.code")}
          name="code"
          required
          autoComplete="off"
          className="font-mono"
        />
      </FormGridItem>
      {defaultZoneId ? (
        <input type="hidden" name="zoneId" value={defaultZoneId} />
      ) : (
        <ParentSelect locale={locale} name="zoneId" options={zones} />
      )}
      <FormGridRow>
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </FormGridRow>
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
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.code")}
          name="code"
          required
          autoComplete="off"
          className="font-mono"
        />
      </FormGridItem>
      {defaultWoredaId ? (
        <input type="hidden" name="woredaId" value={defaultWoredaId} />
      ) : (
        <ParentSelect locale={locale} name="woredaId" options={woredas} />
      )}
      <FormGridRow>
        <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
      </FormGridRow>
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
