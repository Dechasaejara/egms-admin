"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createProductAction,
  loadOrganizationProductionLines,
} from "@/features/catalog/actions";
import type {
  Organization,
  ProductionLine,
  ReferenceItem,
  UnitOfMeasure,
} from "@/lib/api/types";
import { BilingualField, Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { RequiredFieldsHint } from "@/components/ui/RequiredFieldsHint";
import { TextField } from "@/components/ui/TextField";
import { EntityCheckboxList } from "@dechasaejara/react";
import { isManufacturerOrg } from "@/lib/org-type";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateProductForm({
  locale,
  organizations,
  categories,
  units,
  modal = false,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  categories: ReferenceItem[];
  units: UnitOfMeasure[];
  modal?: boolean;
}) {
  const orgRows = useMemo(
    () => (organizations.ok ? organizations.data : []),
    [organizations],
  );
  const [organizationId, setOrganizationId] = useState(orgRows[0]?.id ?? "");
  const [lines, setLines] = useState<ProductionLine[]>([]);
  const [linesPending, setLinesPending] = useState(false);
  const selectedOrg = useMemo(
    () => orgRows.find((org) => org.id === organizationId),
    [orgRows, organizationId],
  );
  const manufacturer = isManufacturerOrg(selectedOrg);

  useEffect(() => {
    if (!organizationId || !manufacturer) {
      setLines([]);
      return;
    }
    let cancelled = false;
    setLinesPending(true);
    void loadOrganizationProductionLines(organizationId).then((next) => {
      if (!cancelled) {
        setLines(next);
        setLinesPending(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [organizationId, manufacturer]);

  return (
    <MutationForm
      action={createProductAction}
      locale={locale}
      className={modalFormShellClass(modal, !modal)}
      validateKey="product"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <input
        type="hidden"
        name="organizationType"
        value={selectedOrg?.organizationType ?? ""}
      />
      <RequiredFieldsHint locale={locale} />
      <FormGrid className={formGridClass(modal)}>
        <FormGridRow>
          <DropdownField
            label={t(locale, "common.organization")}
            locale={locale}
            name="organizationId"
            required
            value={organizationId}
            onValueChange={setOrganizationId}
            placeholder={t(locale, "common.selectOrganization")}
            options={orgRows.map((org) => ({
              value: org.id,
              label: geoLabel(
                { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                locale,
              ),
            }))}
          />
        </FormGridRow>
        <FormGridRow>
          <BilingualField locale={locale} enName="nameEn" amName="nameAm" required />
        </FormGridRow>
        <FormGridRow>
          <BilingualField
            locale={locale}
            enName="brandNameEn"
            amName="brandNameAm"
            kind="brand"
          />
        </FormGridRow>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "catalog.goodsCategory")}
            locale={locale}
            name="goodsCategoryId"
            required
            placeholder={t(locale, "common.selectCategory")}
            options={categories.map((category) => ({
              value: category.id,
              label: geoLabel(category, locale),
            }))}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "catalog.primaryUnit")}
            locale={locale}
            name="primaryUnitId"
            required
            placeholder={t(locale, "common.selectUnit")}
            options={units.map((unit) => ({
              value: unit.id,
              label: `${geoLabel(unit, locale)}${unit.symbol ? ` (${unit.symbol})` : ""}`,
            }))}
          />
        </FormGridItem>
        <FormGridRow>
          <TextField
            label={t(locale, "catalog.manufacturerReference")}
            name="manufacturerReference"
          />
        </FormGridRow>
        {manufacturer ? (
          <FormGridRow>
            <Field
              label={t(locale, "catalog.productionLines")}
              required
              hint={
                !organizationId
                  ? t(locale, "catalog.selectOrganizationFirst")
                  : linesPending
                    ? t(locale, "common.loading")
                    : undefined
              }
            >
              <EntityCheckboxList
                name="productionLineIds"
                label={t(locale, "catalog.productionLines")}
                emptyLabel={t(locale, "catalog.productionLinesEmpty")}
                options={lines.map((line) => ({
                  value: line.id,
                  label: line.lineCode
                    ? `${line.lineCode} · ${line.name}`
                    : line.name,
                }))}
              />
            </Field>
          </FormGridRow>
        ) : null}
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : "sm:w-fit"}>
            {t(locale, "catalog.register")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
