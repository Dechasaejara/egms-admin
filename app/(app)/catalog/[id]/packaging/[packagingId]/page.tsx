import { ProductPackagingPage } from "@/features/catalog/ProductPackagingPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ProductPackagingRoutePage({
  params,
}: {
  params: Promise<{ id: string; packagingId: string }>;
}) {
  const [{ id, packagingId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  return (
    <ProductPackagingPage
      locale={locale}
      actor={session.user}
      productId={id}
      packagingId={packagingId}
    />
  );
}
