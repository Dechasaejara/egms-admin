import { notFound, redirect } from "next/navigation";
import { StampOrderHub } from "@/components/stamps/StampOrderHub";
import { PageFailure } from "@/components/ui/QueryState";
import { getStampOrder } from "@/lib/api/stamps";
import { withAccessToken } from "@/lib/dal";
import { queryRecord } from "@/lib/query";
import { parseListPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { alternatePathForStampOrderId } from "@/lib/stamp-entity-resolve";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampOrderDetailPage({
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
  const pagination = parseListPagination(sp);
  const stampBatchId = (
    Array.isArray(sp.stampBatchId) ? sp.stampBatchId[0] : sp.stampBatchId
  )?.trim();
  const { user } = session;
        const order = await queryRecord((token) => getStampOrder(token, orderId));
  if (!order.ok) {
    if (order.error.status === 404) {
      const alternate = await withAccessToken((token) =>
        alternatePathForStampOrderId(token, orderId),
      );
      if (alternate) redirect(alternate);
      notFound();
    }
    return <PageFailure locale={locale} error={order.error} />;
  }

  return (
    <StampOrderHub
      locale={locale}
      user={user}
      order={order.data}
      pagination={pagination}
      stampBatchId={stampBatchId || undefined}
    />
  );
}
