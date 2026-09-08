"use client";

import { useMemo, useState } from "react";
import { createStampOrderAction } from "@/lib/actions/stamps";
import type { Facility, Organization, Product, ReferenceItem } from "@/lib/api/types";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { normalizeStatus } from "@/lib/workflow";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateStampOrderForm({
  locale,
  organizations,
  facilities,
  products,
  markingTypes,
  modal = true,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  facilities: Facility[];
  products: Product[];
  markingTypes: QueryResult<ReferenceItem[]>;
  modal?: boolean;
}) {
  const [organizationId, setOrganizationId] = useState("");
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

  return (
    <MutationForm
      action={createStampOrderAction}
      locale={locale}
      className={modal ? "grid gap-4 sm:grid-cols-2" : "page-panel page-form-grid"}
      validateKey="stampOrder"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      <DropdownField
        label={t(locale, "common.organization")}
        locale={locale}
        name="organizationId"
        required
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
      <DropdownField
        key={`facility-${organizationId}`}
        label={t(locale, "common.facility")}
        locale={locale}
        name="facilityId"
        required
        disabled={!organizationId}
        placeholder={t(locale, "common.selectFacility")}
        options={orgFacilities.map((facility) => ({
          value: facility.id,
          label: geoLabel(facility, locale),
        }))}
      />
      <DropdownField
        key={`product-${organizationId}`}
        label={t(locale, "common.product")}
        locale={locale}
        name="productId"
        required
        disabled={!organizationId}
        placeholder={t(locale, "common.selectProduct")}
        options={orgProducts.map((product) => ({
          value: product.id,
          label: geoLabel(product, locale),
        }))}
      />
      <DropdownField
        label={t(locale, "common.markingType")}
        locale={locale}
        name="markingTypeId"
        required
        searchable={false}
        placeholder={t(locale, "common.selectType")}
        options={
          markingTypes.ok
            ? markingTypes.data.map((type) => ({
                value: type.id,
                label: geoLabel(type, locale),
              }))
            : []
        }
      />
      <Field label={t(locale, "common.quantity")}>
        <input className="field" name="requestedQty" type="number" min={1} required />
      </Field>
      <Field label={t(locale, "common.requestedDelivery")}>
        <input className="field" name="requestedDeliveryDate" type="date" />
      </Field>
      <div className={modal ? "sm:col-span-2" : "page-form-grid-span-2"}>
        <Field label={t(locale, "common.notes")}>
          <textarea className="field min-h-24" name="notes" rows={3} />
        </Field>
      </div>
      <SubmitButton
        locale={locale}
        className={
          modal
            ? "col-span-full w-full sm:ml-auto sm:w-auto"
            : "page-form-grid-span-2 w-full sm:w-fit"
        }
      >
        {t(locale, "stamps.newOrder")}
      </SubmitButton>
    </MutationForm>
  );
}
