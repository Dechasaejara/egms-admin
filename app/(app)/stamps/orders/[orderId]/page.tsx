import { StampOrderDetailPage } from "@/features/stamps/StampOrderDetailPage";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampOrderDetailRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ orderId }, { locale, session }, sp] = await Promise.all([
    params,
    loadPageBootstrap(),
    searchParams,
  ]);
  return (
    <StampOrderDetailPage
      locale={locale}
      actor={session.user}
      orderId={orderId}
      params={sp}
    />
  );
}
