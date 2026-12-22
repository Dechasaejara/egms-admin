"use server";

import { getOrganization } from "@/lib/api/organizations";
import { getProduct, listProducts } from "@/lib/api/products";
import { getStamp, getStampBatch, getStampByUid, listStampsPage } from "@/lib/api/stamps";
import { isActionState, resolveActionUser } from "@/lib/actions/action-auth";
import {
  capDesignFromRegistry,
  resolveDesignerProduct,
  type CapDesignRegistryContext,
} from "@/lib/cap-designer/registry";
import { stampsForDesignerPicker } from "@/lib/cap-designer/stamp-picker";
import { resolveDesignerVariant } from "@/lib/cap-designer/variant";
import type { CapDesignState } from "@/lib/cap-designer/types";
import { canReadStamps } from "@/lib/auth/permissions";
import type { Product, ProductVariant, Stamp } from "@/lib/api/types";
import { withAccessToken } from "@/lib/dal";
import type { Locale } from "@/lib/i18n";

const STAMP_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type DesignerSourceInput = {
  locale: Locale;
  organizationId?: string;
  productId?: string;
  productVariantId?: string;
  /** Stamp inventory UUID or human UID — resolved server-side. */
  stampId?: string;
};

export type DesignerSourceResult =
  | {
      ok: true;
      organizationId: string;
      productId: string;
      productVariantId: string;
      stampId: string;
      /** Prefer UID in the search field after a successful resolve. */
      stampQuery: string;
      stampLookupError?: string;
      products: Product[];
      variants: ProductVariant[];
      stampPickerStamps: Stamp[];
      design: CapDesignState;
      context: CapDesignRegistryContext;
    }
  | {
      ok: false;
      reason: "forbidden" | "gateway";
      message: string;
    };

async function resolveStampByQuery(token: string, query: string): Promise<Stamp | undefined> {
  const value = query.trim();
  if (!value) return undefined;
  if (STAMP_UUID.test(value)) {
    try {
      return await getStamp(token, value);
    } catch {
      // Fall through — some gateways accept UID-shaped tokens only via /stamps/uid.
    }
  }
  try {
    return await getStampByUid(token, value);
  } catch {
    if (STAMP_UUID.test(value)) return undefined;
    try {
      return await getStamp(token, value);
    } catch {
      return undefined;
    }
  }
}

function mergeStampPicker(picker: Stamp[], stamp?: Stamp): Stamp[] {
  if (!stamp) return picker;
  if (picker.some((row) => row.id === stamp.id)) {
    return picker.map((row) =>
      row.id === stamp.id && !row.uid?.trim() && stamp.uid?.trim()
        ? { ...row, uid: stamp.uid }
        : row,
    );
  }
  return [stamp, ...picker];
}

export async function loadDesignerSourceAction(
  input: DesignerSourceInput,
): Promise<DesignerSourceResult> {
  const user = await resolveActionUser();
  if (isActionState(user)) {
    return { ok: false, reason: "forbidden", message: "Session expired." };
  }

  if (!canReadStamps(user)) {
    return { ok: false, reason: "forbidden", message: "Not allowed to load designer source." };
  }

  const stampQuery = input.stampId?.trim() ?? "";
  let organizationId = input.organizationId?.trim() ?? "";
  let productId = input.productId?.trim() ?? "";
  const productVariantId = input.productVariantId?.trim() ?? "";

  if (!organizationId && !stampQuery) {
    return {
      ok: true,
      organizationId: "",
      productId: "",
      productVariantId: "",
      stampId: "",
      stampQuery: "",
      products: [],
      variants: [],
      stampPickerStamps: [],
      design: capDesignFromRegistry(input.locale).design,
      context: {},
    };
  }

  try {
    return await withAccessToken(async (token) => {
      let stamp: Stamp | undefined;
      let stampLookupError: string | undefined;
      if (stampQuery) {
        stamp = await resolveStampByQuery(token, stampQuery);
        if (!stamp) {
          stampLookupError = `No stamp found for “${stampQuery}”. Try a full UID or stamp UUID.`;
        } else {
          if (!organizationId && stamp.organizationId) {
            organizationId = stamp.organizationId;
          }
          if (!productId && stamp.productId) {
            productId = stamp.productId;
          }
        }
      }

      if (!organizationId) {
        return {
          ok: true as const,
          organizationId: "",
          productId: "",
          productVariantId: "",
          stampId: stamp?.id ?? "",
          stampQuery: stamp?.uid?.trim() || stamp?.id || (stampLookupError ? stampQuery : ""),
          stampLookupError:
            stampLookupError ||
            (stampQuery && !stamp?.organizationId
              ? "Stamp has no organization — select one manually."
              : undefined),
          products: [],
          variants: [],
          stampPickerStamps: stamp ? [stamp] : [],
          design: capDesignFromRegistry(input.locale).design,
          context: {},
        };
      }

      const org = await getOrganization(token, organizationId);
      const products = await listProducts(token, organizationId);
      let product: Product | undefined;
      let variants: ProductVariant[] = [];

      if (productId) {
        const summary = resolveDesignerProduct(products, productId);
        if (summary) {
          product = await getProduct(token, productId);
          variants = product.variants ?? [];
        }
      }

      const variant = resolveDesignerVariant(variants, productVariantId || undefined);

      let stamps: Stamp[] = [];
      if (product?.id) {
        const page = await listStampsPage(token, organizationId, {
          page: 1,
          pageSize: 50,
        });
        stamps = page.data;
      }

      const stampPickerStamps = mergeStampPicker(
        product?.id ? stampsForDesignerPicker(stamps, product.id) : [],
        stamp,
      );

      const batch =
        stamp?.batchId != null
          ? await getStampBatch(token, stamp.batchId).catch(() => null)
          : null;

      const { design, context } = capDesignFromRegistry(
        input.locale,
        org,
        product,
        stamp,
        batch ?? undefined,
        product?.goodsCategory,
        variant,
      );

      return {
        ok: true as const,
        organizationId,
        productId: product?.id ?? "",
        productVariantId: variant?.id ?? "",
        stampId: stamp?.id ?? "",
        stampQuery: stamp?.uid?.trim() || stamp?.id || (stampLookupError ? stampQuery : ""),
        stampLookupError,
        products,
        variants,
        stampPickerStamps,
        design,
        context,
      };
    });
  } catch {
    return { ok: false, reason: "gateway", message: "Could not load designer source." };
  }
}
