import type { ReactNode } from "react";
import type { AdminReferenceRow } from "@/lib/api/types";
import {
  CreateKebeleForm,
  CreateLanguageForm,
  CreateMarkingTypeForm,
  CreatePortForm,
  CreateRegionForm,
  CreateUnitForm,
  CreateWoredaForm,
  CreateZoneForm,
} from "@/components/forms/reference/ReferenceCreateForms";
import {
  EditKebeleForm,
  EditLanguageForm,
  EditMarkingTypeForm,
  EditPortForm,
  EditRegionForm,
  EditUnitForm,
  EditWoredaForm,
  EditZoneForm,
} from "@/components/forms/reference/EditReferenceForms";
import type { ReferenceSlug } from "@/lib/reference-resources";
import type { Locale } from "@/lib/i18n";
import type { QueryResult } from "@/lib/query";

export function editFormForItem(
  locale: Locale,
  slug: ReferenceSlug,
  item: AdminReferenceRow,
) {
  switch (slug) {
    case "languages":
      return <EditLanguageForm locale={locale} item={item} modal />;
    case "regions":
      return <EditRegionForm locale={locale} item={item} modal />;
    case "zones":
      return <EditZoneForm locale={locale} item={item} modal />;
    case "woredas":
      return <EditWoredaForm locale={locale} item={item} modal />;
    case "kebeles":
      return <EditKebeleForm locale={locale} item={item} modal />;
    case "units":
      return <EditUnitForm locale={locale} item={item} modal />;
    case "marking-types":
      return <EditMarkingTypeForm locale={locale} item={item} modal />;
    case "ports":
      return <EditPortForm locale={locale} item={item} modal />;
    default:
      return null;
  }
}

export function createChildForm(
  locale: Locale,
  childSlug: ReferenceSlug,
  parentId: string,
  parentOptions: QueryResult<AdminReferenceRow[]>,
) {
  switch (childSlug) {
    case "zones":
      return (
        <CreateZoneForm
          locale={locale}
          regions={parentOptions}
          modal
          defaultRegionId={parentId}
        />
      );
    case "woredas":
      return (
        <CreateWoredaForm
          locale={locale}
          zones={parentOptions}
          modal
          defaultZoneId={parentId}
        />
      );
    case "kebeles":
      return (
        <CreateKebeleForm
          locale={locale}
          woredas={parentOptions}
          modal
          defaultWoredaId={parentId}
        />
      );
    default:
      return null;
  }
}

export function childEmptyKey(childSlug: ReferenceSlug) {
  switch (childSlug) {
    case "zones":
      return "reference.emptyZones" as const;
    case "woredas":
      return "reference.emptyWoredas" as const;
    case "kebeles":
      return "reference.emptyKebeles" as const;
    default:
      return "reference.empty" as const;
  }
}

export function createFormForResource(
  locale: Locale,
  slug: ReferenceSlug,
  parents: QueryResult<AdminReferenceRow[]> | null,
): ReactNode {
  const emptyParents = { ok: false as const, error: { message: "", code: "", status: 0 } };
  switch (slug) {
    case "languages":
      return <CreateLanguageForm locale={locale} modal />;
    case "regions":
      return <CreateRegionForm locale={locale} modal />;
    case "zones":
      return <CreateZoneForm locale={locale} regions={parents ?? emptyParents} modal />;
    case "woredas":
      return <CreateWoredaForm locale={locale} zones={parents ?? emptyParents} modal />;
    case "kebeles":
      return <CreateKebeleForm locale={locale} woredas={parents ?? emptyParents} modal />;
    case "units":
      return <CreateUnitForm locale={locale} modal />;
    case "marking-types":
      return <CreateMarkingTypeForm locale={locale} modal />;
    case "ports":
      return <CreatePortForm locale={locale} modal />;
    default:
      return null;
  }
}
