import { ProductVariantPage } from "@/features/catalog/ProductVariantPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductVariantRoutePage({
  params,
}: {
  params: Promise<{ id: string; variantId: string }>;
}) {
  const [{ id, variantId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <ProductVariantPage
      locale={locale}
      actor={session.user}
      productId={id}
      variantId={variantId}
    />
  );
}
