"use server";

import { getOrganization } from "@/lib/api/organizations";
import { getProduct, listProducts } from "@/lib/api/products";
import { getStamp, getStampBatch, listStampsPage } from "@/lib/api/stamps";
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

export type DesignerSourceInput = {
  locale: Locale;
  organizationId?: string;
  productId?: string;
  productVariantId?: string;
  stampId?: string;
};

export type DesignerSourceResult =
  | {
      ok: true;
      organizationId: string;
      productId: string;
      productVariantId: string;
      stampId: string;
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

export async function loadDesignerSourceAction(
  input: DesignerSourceInput,
): Promise<DesignerSourceResult> {
  const user = await resolveActionUser();
  if (isActionState(user)) {
    return { ok: false, reason: "forbidden", message: "Session expired." };
  }

  const organizationId = input.organizationId?.trim() ?? "";
  const productId = input.productId?.trim() ?? "";
  const productVariantId = input.productVariantId?.trim() ?? "";
  const stampId = input.stampId?.trim() ?? "";

  if (!organizationId) {
    return {
      ok: true,
      organizationId: "",
      productId: "",
      productVariantId: "",
      stampId: "",
      products: [],
      variants: [],
      stampPickerStamps: [],
      design: capDesignFromRegistry(input.locale).design,
      context: {},
    };
  }

  if (!canReadStamps(user)) {
    return { ok: false, reason: "forbidden", message: "Not allowed to load designer source." };
  }

  try {
    const payload = await withAccessToken(async (token) => {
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
      if (product?.id && canReadStamps(user)) {
        const page = await listStampsPage(token, organizationId, {
          page: 1,
          pageSize: 50,
        });
        stamps = page.data;
      }

      const stampPickerStamps = product?.id
        ? stampsForDesignerPicker(stamps, product.id)
        : [];
      let stamp: Stamp | undefined;
      if (stampId) {
        const fromPicker = stampPickerStamps.find((row) => row.id === stampId);
        const fromPage = stamps.find((row) => row.id === stampId);
        const loaded =
          fromPicker ??
          fromPage ??
          (await getStamp(token, stampId).catch(() => undefined));
        if (loaded) {
          const pickerUid = fromPicker?.uid?.trim();
          stamp =
            pickerUid && !loaded.uid?.trim()
              ? { ...loaded, uid: pickerUid }
              : loaded;
        }
      }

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
        organizationId,
        productId: product?.id ?? "",
        productVariantId: variant?.id ?? "",
        stampId: stamp?.id ?? "",
        products,
        variants,
        stampPickerStamps,
        design,
        context,
      };
    });

    return {
      ok: true,
      ...payload,
    };
  } catch {
    return { ok: false, reason: "gateway", message: "Could not load designer source." };
  }
}
