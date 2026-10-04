import type { Organization, Product, ReferenceItem, Stamp, StampBatch } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { defaultStampUid } from "@/lib/cap-designer/dot-code";
import { syncStampIdentity } from "@/lib/cap-designer/stamp-identity";
import { DEFAULT_CAP_DESIGN, type CapDesignState } from "@/lib/cap-designer/types";
import type { Locale } from "@/lib/i18n";

export type CapDesignRegistryContext = {
  organizationId?: string;
  organizationName?: string;
  productId?: string;
  productName?: string;
  stampId?: string;
  tin?: string;
  registrationNumber?: string;
  goodsCategoryId?: string;
  goodsCategoryName?: string;
  goodsCategoryCode?: string;
  packagingLevel?: string;
};

function pickBilingual(locale: Locale, en?: string, am?: string) {
  if (locale === "am") return (am || en || "").trim();
  return (en || am || "").trim();
}

function truncate(value: string, max: number) {
  return value.slice(0, max);
}

function addYears(iso: string | undefined, years: number) {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  date.setFullYear(date.getFullYear() + years);
  return date.toISOString();
}

export function capDesignFromRegistry(
  locale: Locale,
  org?: Organization,
  product?: Product,
  stamp?: Stamp,
  batch?: StampBatch,
  goodsCategory?: ReferenceItem,
): { design: CapDesignState; context: CapDesignRegistryContext } {
  if (!org && !product && !stamp) {
    return { design: DEFAULT_CAP_DESIGN, context: {} };
  }

  const trade = pickBilingual(locale, org?.tradeNameEn, org?.tradeNameAm);
  const legal = pickBilingual(locale, org?.legalNameEn, org?.legalNameAm);
  const productName = pickBilingual(locale, product?.nameEn, product?.nameAm);
  const brandLine = pickBilingual(locale, product?.brandNameEn, product?.brandNameAm);
  const category = goodsCategory ?? product?.goodsCategory;
  const uid = truncate(stamp?.uid?.trim() || defaultStampUid(product?.id, org?.id), 64);
  const identity = syncStampIdentity(uid);
  const productionIso = stamp?.activatedAt || stamp?.createdAt || batch?.createdAt;
  const expiryIso = batch?.expiresAt || addYears(productionIso, 2);
  const expiry = formatDate(expiryIso, locale);

  const design: CapDesignState = {
    ...DEFAULT_CAP_DESIGN,
    ...identity,
    stampUid: truncate(identity.stampUid, 64),
    dotCode: truncate(identity.dotCode.replace(/^0000-/, "DC-"), 24),
    companyName: truncate((trade || legal || DEFAULT_CAP_DESIGN.companyName).toUpperCase(), 36),
    productName: truncate(
      (productName || brandLine || DEFAULT_CAP_DESIGN.productName).toUpperCase(),
      32,
    ),
    expiryDate: expiry === "—" ? DEFAULT_CAP_DESIGN.expiryDate : `EXP: ${expiry}`,
    showExpiry: Boolean(expiryIso),
  };

  return {
    design,
    context: {
      organizationId: org?.id,
      organizationName: legal || trade,
      productId: product?.id,
      productName: productName || brandLine,
      stampId: stamp?.id,
      tin: org?.tin,
      registrationNumber: org?.registrationNumber,
      goodsCategoryId: category?.id ?? product?.goodsCategoryId,
      goodsCategoryName: category
        ? pickBilingual(locale, category.nameEn, category.nameAm)
        : undefined,
      goodsCategoryCode: category?.code,
    },
  };
}

export function resolveDesignerProduct(products: Product[], productId?: string) {
  if (!productId) return products[0];
  return products.find((item) => item.id === productId) ?? products[0];
}

export function resolveDesignerGoodsCategory(
  categories: ReferenceItem[],
  categoryId?: string,
  product?: Product,
) {
  const id = categoryId || product?.goodsCategoryId;
  if (!id) return product?.goodsCategory ?? categories[0];
  return (
    categories.find((item) => item.id === id) ??
    product?.goodsCategory ??
    categories.find((item) => item.id === product?.goodsCategoryId)
  );
}

export function resolveDesignerStamp(stamps: Stamp[], productId?: string) {
  const scoped = productId ? stamps.filter((item) => item.productId === productId) : stamps;
  return scoped.find((item) => item.uid?.trim()) ?? scoped[0] ?? stamps[0];
}
