"use client";

import { useEffect, useMemo, useState } from "react";
import { createStampOrderAction } from "@/lib/actions/stamps";
import { loadActiveProductionLines } from "@/lib/actions/production-lines";
import { loadProductVariants } from "@/lib/actions/products";
import type { Facility, Organization, Product, ProductVariant, ProductionLine, ReferenceItem } from "@/lib/api/types";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { isImporterOrg, stampOrderLocationKind } from "@/lib/org-type";
import { normalizeStatus } from "@/lib/workflow";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function activeVariants(variants?: Product["variants"]) {
  return (variants ?? []).filter((variant) => {
    const status = normalizeStatus(variant.status);
    return !status || status === "ACTIVE";
  });
}

function linkedProductIds(line?: ProductionLine) {
  if (!line) return [];
  const ids = [
    ...(line.productIds ?? []),
    ...(line.products ?? []).map((product) => product.id),
  ];
  return [...new Set(ids.filter(Boolean))];
}

export function CreateStampOrderForm({
  locale,
  organizations,
  facilities,
  products,
  markingTypes,
  ports,
  initialOrganizationId,
  modal = true,
}: {
  locale: Locale;
  organizations: QueryResult<Organization[]>;
  facilities: Facility[];
  products: Product[];
  markingTypes: QueryResult<ReferenceItem[]>;
  ports: ReferenceItem[];
  initialOrganizationId?: string;
  modal?: boolean;
}) {
  const [organizationId, setOrganizationId] = useState(() => {
    if (
      initialOrganizationId &&
      organizations.ok &&
      organizations.data.some((org) => org.id === initialOrganizationId)
    ) {
      return initialOrganizationId;
    }
    return organizations.ok ? organizations.data[0]?.id ?? "" : "";
  });
  const [facilityId, setFacilityId] = useState("");
  const [productionLineId, setProductionLineId] = useState("");
  const [productId, setProductId] = useState("");
  const [lines, setLines] = useState<ProductionLine[]>([]);
  const [loadedVariants, setLoadedVariants] = useState<ProductVariant[] | null>(null);
  const selectedOrg = useMemo(
    () =>
      organizations.ok
        ? organizations.data.find((org) => org.id === organizationId)
        : undefined,
    [organizations, organizationId],
  );
  const locationKind = stampOrderLocationKind(selectedOrg);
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
  const activePorts = useMemo(
    () => ports.filter((port) => normalizeStatus(port.status) === "ACTIVE"),
    [ports],
  );
  const selectedLine = lines.find((line) => line.id === productionLineId);
  const lineProductIds = linkedProductIds(selectedLine);
  const selectableProducts = useMemo(() => {
    if (locationKind !== "facility" || lineProductIds.length === 0) return orgProducts;
    return orgProducts.filter((product) => lineProductIds.includes(product.id));
  }, [locationKind, lineProductIds, orgProducts]);
  const selectedProduct = selectableProducts.find((product) => product.id === productId);
  const variants = activeVariants(loadedVariants ?? selectedProduct?.variants);

  useEffect(() => {
    if (!productId) {
      setLoadedVariants(null);
      return;
    }
    const local = selectableProducts.find((product) => product.id === productId);
    if (local?.variants) {
      setLoadedVariants(null);
      return;
    }
    let cancelled = false;
    void loadProductVariants(productId).then((next) => {
      if (!cancelled) setLoadedVariants(next);
    });
    return () => {
      cancelled = true;
    };
  }, [productId, selectableProducts]);

  useEffect(() => {
    if (locationKind !== "facility" || !facilityId) {
      setLines([]);
      return;
    }
    let cancelled = false;
    void loadActiveProductionLines(facilityId).then((next) => {
      if (!cancelled) setLines(next);
    });
    return () => {
      cancelled = true;
    };
  }, [facilityId, locationKind]);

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
          onValueChange={(next) => {
            setOrganizationId(next);
            setFacilityId("");
            setProductionLineId("");
            setProductId("");
          }}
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
      {locationKind === "facility" ? (
        <DropdownField
          key={`facility-${organizationId}`}
          label={t(locale, "common.facility")}
          locale={locale}
          name="facilityId"
          required
          disabled={!organizationId}
          value={facilityId}
          onValueChange={(next) => {
            setFacilityId(next);
            setProductionLineId("");
            setProductId("");
          }}
          placeholder={t(locale, "common.selectFacility")}
          options={orgFacilities.map((facility) => ({
            value: facility.id,
            label: geoLabel(facility, locale),
          }))}
        />
      ) : organizationId ? (
        <DropdownField
          key={`port-${organizationId}`}
          label={t(locale, "common.port")}
          locale={locale}
          name="portId"
          required
          disabled={!organizationId}
          placeholder={t(locale, "common.selectPort")}
          options={activePorts.map((port) => ({
            value: port.id,
            label: geoLabel(port, locale),
          }))}
        />
      ) : (
        <Field label={t(locale, "common.port")}>
          <p className="text-sm text-ink-soft">{t(locale, "common.selectOrganization")}</p>
        </Field>
      )}
      {selectedOrg && isImporterOrg(selectedOrg) ? (
        <p className="text-sm text-ink-soft sm:col-span-2">{t(locale, "stamps.importerPortHint")}</p>
      ) : null}
      {locationKind === "facility" ? (
        <DropdownField
          key={`line-${facilityId}`}
          label={t(locale, "stamps.productionLine")}
          locale={locale}
          name="productionLineId"
          required
          disabled={!facilityId}
          value={productionLineId}
          onValueChange={(next) => {
            setProductionLineId(next);
            setProductId("");
          }}
          placeholder={t(locale, "stamps.selectProductionLine")}
          options={lines.map((line) => ({
            value: line.id,
            label: line.lineCode ? `${line.lineCode} · ${line.name}` : line.name,
          }))}
        />
      ) : null}
      <DropdownField
        key={`product-${organizationId}-${productionLineId}`}
        label={t(locale, "common.product")}
        locale={locale}
        name="productId"
        required
        disabled={!organizationId || (locationKind === "facility" && !productionLineId)}
        value={productId}
        onValueChange={(next) => {
          setProductId(next);
          setLoadedVariants(null);
        }}
        placeholder={t(locale, "common.selectProduct")}
        options={selectableProducts.map((product) => ({
          value: product.id,
          label: geoLabel(product, locale),
        }))}
      />
      {variants.length > 0 ? (
        <DropdownField
          key={`variant-${productId}`}
          label={t(locale, "stamps.productVariant")}
          locale={locale}
          name="productVariantId"
          required
          placeholder={t(locale, "stamps.selectVariant")}
          options={variants.map((variant) => ({
            value: variant.id,
            label: geoLabel(
              { nameEn: variant.nameEn || variant.code, nameAm: variant.nameAm },
              locale,
            ),
          }))}
        />
      ) : null}
      <DropdownField
        label={t(locale, "common.markingType")}
        locale={locale}
        name="markingTypeId"
        required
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
        <DateField locale={locale} name="requestedDeliveryDate" />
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
