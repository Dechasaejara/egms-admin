import type { ReactNode } from "react";
import { updateReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";
import { RECORD_STATUSES } from "@/lib/api/types";

const STATUS_OPTIONS = RECORD_STATUSES.map((value) => ({ value, label: value }));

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
  return (
    <MutationForm
      action={updateReferenceAction.bind(null, resource, item.id)}
      locale={locale}
      className={modal ? undefined : modalFormShellClass(false)}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.code")}
            value={item.code}
            readOnly
            disabled
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.status")}
            locale={locale}
            name="status"
            defaultValue={item.status ?? "ACTIVE"}
            options={STATUS_OPTIONS}
          />
        </FormGridItem>
        {children}
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveFrom")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveFrom"
              defaultValue={item.effectiveFrom ? item.effectiveFrom.slice(0, 16) : undefined}
            />
          </Field>
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "reference.effectiveTo")}>
            <DateField
              locale={locale}
              mode="datetime"
              name="effectiveTo"
              defaultValue={item.effectiveTo ? item.effectiveTo.slice(0, 16) : undefined}
            />
          </Field>
        </FormGridItem>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : undefined}>
            {t(locale, "common.update")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}

function EditBilingualNames({
  locale,
  item,
}: {
  locale: Locale;
  item: AdminReferenceRow;
}) {
  return (
    <FormGridRow>
      <BilingualField
        locale={locale}
        enName="nameEn"
        amName="nameAm"
        enDefault={item.nameEn || item.name}
        amDefault={item.nameAm || item.nativeName}
      />
    </FormGridRow>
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
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.name")}
          name="name"
          defaultValue={item.name ?? item.nameEn ?? ""}
          required
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "reference.nativeName")}
          name="nativeName"
          defaultValue={item.nativeName ?? item.nameAm ?? ""}
        />
      </FormGridItem>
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
  return (
    <EditFormShell locale={locale} resource="regions" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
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
  return (
    <EditFormShell locale={locale} resource="ports" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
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
  return (
    <EditFormShell locale={locale} resource="zones" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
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
  return (
    <EditFormShell locale={locale} resource="woredas" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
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
  return (
    <EditFormShell locale={locale} resource="kebeles" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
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
  return (
    <EditFormShell locale={locale} resource="units-of-measure" item={item} modal={modal}>
      <FormGridItem span={6}>
        <TextField label={t(locale, "reference.symbol")} name="symbol" defaultValue={item.symbol ?? ""} />
      </FormGridItem>
      <EditBilingualNames locale={locale} item={item} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "reference.decimalScale")}
          name="decimalScale"
          type="number"
          min={0}
          defaultValue={item.decimalScale ?? ""}
        />
      </FormGridItem>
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
  return (
    <EditFormShell locale={locale} resource="marking-types" item={item} modal={modal}>
      <EditBilingualNames locale={locale} item={item} />
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionEn")}
          name="descriptionEn"
          defaultValue={item.descriptionEn ?? ""}
        />
      </FormGridItem>
      <FormGridItem span={6}>
        <TextField
          label={t(locale, "common.descriptionAm")}
          name="descriptionAm"
          defaultValue={item.descriptionAm ?? ""}
        />
      </FormGridItem>
    </EditFormShell>
  );
}
