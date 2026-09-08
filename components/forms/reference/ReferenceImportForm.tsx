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
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const gridClass = modal ? "grid gap-4 sm:grid-cols-2" : "page-form-grid max-w-3xl";

  return (
    <MutationForm action={importReferenceAction} locale={locale} className={gridClass}>
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "admin.importResource")}
        locale={locale}
        name="resource"
        required
        searchable={false}
        clearable={false}
        value={resource}
        onValueChange={setResource}
        options={IMPORT_RESOURCES.map((item) => ({
          value: item.value,
          label: t(locale, item.labelKey),
        }))}
      />
      {resource === "region" ? <ReferenceRegionFields locale={locale} /> : null}
      {resource === "language" ? <ReferenceLanguageFields locale={locale} /> : null}
      {resource === "unit-of-measure" ? <ReferenceUnitFields locale={locale} /> : null}
      {resource === "goods-category" ? (
        <ReferenceCategoryFields locale={locale} categories={categories} />
      ) : null}
      <p className={`text-sm text-ink-soft ${span2}`}>{t(locale, "admin.importHint")}</p>
      <SubmitButton
        locale={locale}
        className={modal ? "col-span-full w-full sm:ml-auto sm:w-auto" : `${span2} w-full sm:w-fit`}
      >
        {t(locale, "admin.importRun")}
      </SubmitButton>
    </MutationForm>
  );
}
