"use client";

import { useState } from "react";
import { importReferenceAction } from "@/lib/actions/admin";
import type { AdminReferenceRow } from "@/lib/api/types";
import {
  ReferenceCategoryFields,
  ReferenceLanguageFields,
  ReferenceRegionFields,
  ReferenceUnitFields,
} from "@/components/forms/reference/ReferenceFieldGroups";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FORM_GRID_FULL_CLASS,
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

const IMPORT_RESOURCES = [
  { value: "region", labelKey: "reference.regions" as const },
  { value: "goods-category", labelKey: "nav.categories" as const },
  { value: "unit-of-measure", labelKey: "reference.units" as const },
  { value: "language", labelKey: "reference.languages" as const },
] as const;

export function ReferenceImportForm({
  locale,
  defaultResource = "region",
  categories,
  modal = false,
}: {
  locale: Locale;
  defaultResource?: string;
  categories?: QueryResult<AdminReferenceRow[]>;
  modal?: boolean;
}) {
  const [resource, setResource] = useState(defaultResource);

  return (
    <MutationForm
      action={importReferenceAction}
      locale={locale}
      className={modal ? undefined : modalFormShellClass(false)}
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={`${formGridClass(modal)}${modal ? "" : " max-w-3xl"}`}>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "admin.importResource")}
            locale={locale}
            name="resource"
            required
            value={resource}
            onValueChange={setResource}
            options={IMPORT_RESOURCES.map((item) => ({
              value: item.value,
              label: t(locale, item.labelKey),
            }))}
          />
        </FormGridItem>
        {resource === "region" ? <ReferenceRegionFields locale={locale} /> : null}
        {resource === "language" ? <ReferenceLanguageFields locale={locale} /> : null}
        {resource === "unit-of-measure" ? <ReferenceUnitFields locale={locale} /> : null}
        {resource === "goods-category" ? (
          <ReferenceCategoryFields locale={locale} categories={categories} />
        ) : null}
        <FormGridRow>
          <p className={`text-sm text-ink-soft ${FORM_GRID_FULL_CLASS}`}>
            {t(locale, "admin.importHint")}
          </p>
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : undefined}>
            {t(locale, "admin.importRun")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
