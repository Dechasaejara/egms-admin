"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CapDesigner } from "@/features/designer/components/CapDesigner";
import { loadDesignerSourceAction, type DesignerSourceInput } from "@/features/designer/actions";
import type { CapDesignRegistryContext } from "@/lib/cap-designer/registry";
import { DEFAULT_CAP_DESIGN, type CapDesignState } from "@/lib/cap-designer/types";
import type { ProductVariant, Stamp } from "@/lib/api/types";
import { useToast } from "@/components/ui/Toast";
import type { Locale } from "@/lib/i18n";

type OrganizationOption = {
  id: string;
  legalNameEn: string;
  legalNameAm?: string;
};

type ProductOption = {
  id: string;
  nameEn: string;
  nameAm?: string;
  brandNameEn?: string;
  brandNameAm?: string;
};

export type DesignerSourcePatch = {
  organizationId?: string | null;
  productId?: string | null;
  productVariantId?: string | null;
  stampId?: string | null;
};

export type DesignerSourceLoadingFacet =
  | "organization"
  | "product"
  | "variant"
  | "stamp"
  | null;

function inferLoadingFacet(patch: DesignerSourcePatch): DesignerSourceLoadingFacet {
  if (patch.organizationId !== undefined) return "organization";
  if (patch.productId !== undefined) return "product";
  if (patch.productVariantId !== undefined) return "variant";
  if (patch.stampId !== undefined) return "stamp";
  return null;
}

function buildDesignerUrl(patch: {
  organizationId: string;
  productId: string;
  productVariantId: string;
  stampId: string;
}) {
  const params = new URLSearchParams();
  if (patch.organizationId) params.set("organizationId", patch.organizationId);
  if (patch.productId) params.set("productId", patch.productId);
  if (patch.productVariantId) params.set("productVariantId", patch.productVariantId);
  if (patch.stampId) params.set("stampId", patch.stampId);
  const query = params.toString();
  return query ? `/designer?${query}` : "/designer";
}

export function CapDesignerStudio({
  locale,
  organizations,
  initialParams,
}: {
  locale: Locale;
  organizations: OrganizationOption[];
  initialParams: {
    organizationId?: string;
    productId?: string;
    productVariantId?: string;
    stampId?: string;
  };
}) {
  const toast = useToast();
  const [, startTransition] = useTransition();
  const requestRef = useRef(0);

  const [organizationId, setOrganizationId] = useState(initialParams.organizationId?.trim() ?? "");
  const [productId, setProductId] = useState(initialParams.productId?.trim() ?? "");
  const [productVariantId, setProductVariantId] = useState(
    initialParams.productVariantId?.trim() ?? "",
  );
  const [stampId, setStampId] = useState(initialParams.stampId?.trim() ?? "");
  const [stampQuery, setStampQuery] = useState(initialParams.stampId?.trim() ?? "");
  const [loadingFacet, setLoadingFacet] = useState<DesignerSourceLoadingFacet>(null);

  const [products, setProducts] = useState<ProductOption[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [stampPickerStamps, setStampPickerStamps] = useState<Stamp[]>([]);
  const [design, setDesign] = useState<CapDesignState>(DEFAULT_CAP_DESIGN);
  const [registryContext, setRegistryContext] = useState<CapDesignRegistryContext>({});
  const [sourceRevision, setSourceRevision] = useState(0);

  const applySource = useCallback(
    (patch: DesignerSourcePatch) => {
      const nextOrg =
        patch.organizationId !== undefined ? (patch.organizationId ?? "") : organizationId;

      let nextProduct = productId;
      if (patch.organizationId !== undefined) nextProduct = "";
      else if (patch.productId !== undefined) nextProduct = patch.productId ?? "";

      let nextVariant = productVariantId;
      if (patch.organizationId !== undefined || patch.productId !== undefined) nextVariant = "";
      else if (patch.productVariantId !== undefined) nextVariant = patch.productVariantId ?? "";

      // Keep an unresolved search string in the search field; only commit UUID after resolve.
      // Org/product filter changes clear the stamp selection (product-scoped picker).
      let stampQueryForRequest = stampId;
      if (patch.organizationId !== undefined || patch.productId !== undefined) {
        stampQueryForRequest = patch.stampId !== undefined ? (patch.stampId ?? "") : "";
      } else if (patch.stampId !== undefined) {
        stampQueryForRequest = patch.stampId ?? "";
      }

      if (patch.stampId !== undefined || patch.organizationId !== undefined || patch.productId !== undefined) {
        if (!stampQueryForRequest) setStampQuery("");
        setStampId("");
      }

      setOrganizationId(nextOrg);
      setProductId(nextProduct);
      setProductVariantId(nextVariant);
      setLoadingFacet(inferLoadingFacet(patch));

      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      startTransition(() => {
        const input: DesignerSourceInput = {
          locale,
          organizationId: nextOrg || undefined,
          productId: nextProduct || undefined,
          productVariantId: nextVariant || undefined,
          stampId: stampQueryForRequest || undefined,
        };
        void loadDesignerSourceAction(input).then((result) => {
          if (requestRef.current !== requestId) return;
          setLoadingFacet(null);

          if (!result.ok) {
            toast.show(result.message, "error");
            return;
          }

          setOrganizationId(result.organizationId);
          setProductId(result.productId);
          setProductVariantId(result.productVariantId);
          setStampId(result.stampId);
          setStampQuery(result.stampQuery);
          setProducts(
            result.products.map((row) => ({
              id: row.id,
              nameEn: row.nameEn,
              nameAm: row.nameAm,
              brandNameEn: row.brandNameEn,
              brandNameAm: row.brandNameAm,
            })),
          );
          setVariants(result.variants);
          setStampPickerStamps(result.stampPickerStamps);
          setRegistryContext(result.context);

          if (result.stampLookupError) {
            toast.show(result.stampLookupError, "error");
          }

          if (result.stampId || patch.stampId !== undefined) {
            setDesign(result.design);
            setSourceRevision((value) => value + 1);
          }

          const href = buildDesignerUrl({
            organizationId: result.organizationId,
            productId: result.productId,
            productVariantId: result.productVariantId,
            stampId: result.stampId,
          });
          window.history.replaceState(null, "", href);
        });
      });
    },
    [locale, organizationId, productId, productVariantId, stampId, toast],
  );

  useEffect(() => {
    applySource({
      organizationId: initialParams.organizationId ?? null,
      productId: initialParams.productId ?? null,
      productVariantId: initialParams.productVariantId ?? null,
      stampId: initialParams.stampId ?? null,
    });
    // Hydrate once from the initial URL; later changes use applySource only.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount hydrate
  }, []);

  return (
    <CapDesigner
      locale={locale}
      initialDesign={design}
      registryContext={registryContext}
      sourceRevision={sourceRevision}
      sourceLoadingFacet={loadingFacet}
      organizationSelected={Boolean(organizationId)}
      organizations={organizations}
      organizationId={organizationId}
      products={products}
      productId={productId}
      variants={variants}
      productVariantId={productVariantId}
      stampPickerStamps={stampPickerStamps}
      stampId={stampId}
      stampQuery={stampQuery}
      onStampQueryChange={setStampQuery}
      onSourceChange={applySource}
    />
  );
}
