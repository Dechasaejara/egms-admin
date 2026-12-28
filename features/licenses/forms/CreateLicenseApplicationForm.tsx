"use client";

import { useMemo, useState } from "react";
import { createLicenseApplicationAction } from "@/features/licenses/actions";
import type { Facility, LicenseType, Organization, Product } from "@/lib/api/types";
import { geoLabel } from "@/components/ui/Bilingual";
import { Surface } from "@/components/ui/Card";
import { DropdownField } from "@/components/ui/Dropdown";
import { EntityCheckboxList } from "@dechasaejara/react";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import { licenseTypeValue } from "@/lib/format";
import { isImporterOrg } from "@/lib/org-type";
import { normalizeStatus } from "@/features/workflows/workflow";
import type { QueryResult } from "@/lib/query";
import { licenseTypeLabel, t, type Locale } from "@/lib/i18n";

export function CreateLicenseApplicationForm({
  locale,
  organizations,
  licenseTypes,
  facilities,
  products,
  modal = true,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  licenseTypes: QueryResult<LicenseType[]>;
  facilities: Facility[];
  products: Product[];
  modal?: boolean;
}) {
  const [organizationId, setOrganizationId] = useState("");
  const selectedOrg = useMemo(
    () =>
      organizations.ok
        ? organizations.data.find((org) => org.id === organizationId)
        : undefined,
    [organizations, organizationId],
  );
  const visibleTypes = useMemo(() => {
    const types = licenseTypes.ok ? licenseTypes.data : [];
    if (!selectedOrg) return types;
    if (isImporterOrg(selectedOrg)) {
      return types.filter((type) => licenseTypeValue(type) === "IMPORT");
    }
    return types.filter((type) => licenseTypeValue(type) !== "IMPORT");
  }, [selectedOrg, licenseTypes]);
  const orgFacilities = useMemo(
    () =>
      facilities.filter(
        (facility) =>
          facility.organizationId === organizationId &&
          normalizeStatus(facility.status) === "ACTIVE",
      ),
    [facilities, organizationId],
  );
  const orgProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.organizationId === organizationId &&
          normalizeStatus(product.status) === "ACTIVE",
      ),
    [products, organizationId],
  );
  const canSubmit = licenseTypes.ok && visibleTypes.length > 0;
  const importer = selectedOrg ? isImporterOrg(selectedOrg) : false;

  const form = (
    <MutationForm
      action={createLicenseApplicationAction}
      locale={locale}
      validateKey="licenseApplication"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <FormGrid className={formGridClass(modal)}>
        {!licenseTypes.ok ? (
          <FormGridRow>
            <SectionFailure locale={locale} error={licenseTypes.error} />
          </FormGridRow>
        ) : null}
        <FormGridItem span={6}>
          <DropdownField
            label={t(locale, "common.organization")}
            locale={locale}
            name="organizationId"
            required
            disabled={!canSubmit}
            value={organizationId}
            onValueChange={setOrganizationId}
            placeholder={t(locale, "common.selectOrganization")}
            options={
              organizations.ok
                ? organizations.data.map((org) => ({
                    value: org.id,
                    label: geoLabel(
                      { nameEn: org.legalNameEn, nameAm: org.legalNameAm },
                      locale,
                    ),
                  }))
                : []
            }
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <DropdownField
            key={`license-type-${organizationId}`}
            label={t(locale, "licenses.licenseType")}
            locale={locale}
            name="licenseType"
            required
            disabled={!canSubmit || !organizationId}
            placeholder={t(locale, "common.selectType")}
            options={visibleTypes.flatMap((type) => {
              const value = licenseTypeValue(type);
              if (!value) return [];
              return [{ value, label: licenseTypeLabel(locale, type) }];
            })}
          />
        </FormGridItem>
        {organizationId ? (
          <FormGridRow>
            <div className="space-y-4">
              {!importer ? (
                <EntityCheckboxList
                  locale={locale}
                  name="facilityIds"
                  label={t(locale, "licenses.linkedFacilitiesOptional")}
                  emptyLabel={t(locale, "licenses.noLinkedOptions")}
                  options={orgFacilities.map((facility) => ({
                    value: facility.id,
                    label: geoLabel(facility, locale),
                  }))}
                />
              ) : null}
              <EntityCheckboxList
                locale={locale}
                name="productIds"
                label={
                  importer
                    ? t(locale, "licenses.linkedProductsRequired")
                    : t(locale, "licenses.linkedProductsOptional")
                }
                emptyLabel={t(locale, "licenses.noLinkedOptions")}
                options={orgProducts.map((product) => ({
                  value: product.id,
                  label: geoLabel(product, locale),
                }))}
              />
            </div>
          </FormGridRow>
        ) : null}
        {selectedOrg && importer ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">{t(locale, "licenses.importerHint")}</p>
          </FormGridRow>
        ) : null}
        {licenseTypes.ok && visibleTypes.length === 0 ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">{t(locale, "licenses.emptyTypes")}</p>
          </FormGridRow>
        ) : null}
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton
            locale={locale}
            className={modal ? "w-full sm:w-auto" : undefined}
          >
            {t(locale, "licenses.newApplication")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );

  if (modal) return form;
  return <Surface>{form}</Surface>;
}
