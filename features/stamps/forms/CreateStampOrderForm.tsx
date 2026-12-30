"use client";

import { useEffect, useMemo, useState } from "react";
import { createStampOrderAction } from "@/lib/actions/stamps";
import { loadActiveProductionLines } from "@/lib/actions/production-lines";
import { loadProductVariants } from "@/features/catalog/actions";
import type { Facility, Organization, Product, ProductVariant, ProductionLine, ReferenceItem } from "@/lib/api/types";
import { Field, geoLabel } from "@/components/ui/Bilingual";
import { DateField } from "@dechasaejara/react";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  formGridClass,
  modalFormShellClass,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import { isImporterOrg, stampOrderLocationKind } from "@/lib/org-type";
import { normalizeStatus } from "@/features/workflows/workflow";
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
  const [loadedVariants, setLoadedVariants] = useState<{
    productId: string;
    variants: ProductVariant[];
  } | null>(null);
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
  const visibleLines =
    locationKind === "facility" && facilityId ? lines : [];
  const selectedLine = visibleLines.find((line) => line.id === productionLineId);
  const lineProductIds = linkedProductIds(selectedLine);
  const selectableProducts = useMemo(() => {
    if (locationKind !== "facility") return orgProducts;
    if (!productionLineId) return [];
    if (lineProductIds.length === 0) return [];
    return orgProducts.filter((product) => lineProductIds.includes(product.id));
  }, [locationKind, productionLineId, lineProductIds, orgProducts]);
  const selectedProduct = selectableProducts.find((product) => product.id === productId);
  const variants = activeVariants(
    productId
      ? loadedVariants?.productId === productId
        ? loadedVariants.variants
        : selectedProduct?.variants
      : undefined,
  );

  useEffect(() => {
    if (!productId) return;
    const local = selectableProducts.find((product) => product.id === productId);
    if (local?.variants) return;
    let cancelled = false;
    void loadProductVariants(productId).then((next) => {
      if (!cancelled) setLoadedVariants({ productId, variants: next });
    });
    return () => {
      cancelled = true;
    };
  }, [productId, selectableProducts]);

  useEffect(() => {
    if (locationKind !== "facility" || !facilityId) return;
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
      className={modal ? undefined : modalFormShellClass(false, true)}
      validateKey="stampOrder"
    >
      {modal ? <input type="hidden" name="_modal" value="1" /> : null}
      {productionLineId ? (
        <input type="hidden" name="lineProductIds" value={lineProductIds.join(",")} />
      ) : null}
      <FormGrid className={formGridClass(modal)}>
        <FormGridItem span={6}>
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
        </FormGridItem>
        {locationKind === "facility" ? (
          <FormGridItem span={6}>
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
          </FormGridItem>
        ) : organizationId ? (
          <FormGridItem span={6}>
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
          </FormGridItem>
        ) : (
          <FormGridItem span={6}>
            <Field label={t(locale, "common.port")}>
              <p className="text-sm text-ink-soft">{t(locale, "common.selectOrganization")}</p>
            </Field>
          </FormGridItem>
        )}
        {selectedOrg && isImporterOrg(selectedOrg) ? (
          <FormGridRow>
            <p className="text-sm text-ink-soft">{t(locale, "stamps.importerPortHint")}</p>
          </FormGridRow>
        ) : null}
        {locationKind === "facility" ? (
          <FormGridItem span={6}>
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
              options={visibleLines.map((line) => ({
                value: line.id,
                label: line.lineCode ? `${line.lineCode} · ${line.name}` : line.name,
              }))}
            />
          </FormGridItem>
        ) : null}
        <FormGridItem span={6}>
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
        </FormGridItem>
        {variants.length > 0 ? (
          <FormGridItem span={6}>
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
          </FormGridItem>
        ) : null}
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "common.quantity")}
            name="requestedQty"
            type="number"
            min={1}
            required
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <Field label={t(locale, "common.requestedDelivery")} optional>
            <DateField locale={locale} name="requestedDeliveryDate" />
          </Field>
        </FormGridItem>
        <FormGridRow>
          <TextArea
            label={t(locale, "common.notes")}
            name="notes"
            rows={3}
            className="min-h-24"
            optional
          />
        </FormGridRow>
        <FormGridRow className={modal ? "flex justify-end" : undefined}>
          <SubmitButton locale={locale} className={modal ? "sm:w-auto" : undefined}>
            {t(locale, "stamps.newOrder")}
          </SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
