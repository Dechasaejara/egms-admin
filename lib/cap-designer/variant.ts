import type { ProductVariant } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

export function resolveDesignerVariant(
  variants: ProductVariant[],
  variantId?: string,
): ProductVariant | undefined {
  if (!variants.length || !variantId?.trim()) return undefined;
  return variants.find((row) => row.id === variantId);
}

export function variantDisplayName(
  locale: Locale,
  variant: ProductVariant,
) {
  const en = variant.nameEn?.trim() || variant.code;
  const am = variant.nameAm?.trim();
  if (locale === "am" && am) return am;
  return en;
}