import { notFound, redirect } from "next/navigation";
import { StampOrderHub } from "@/components/stamps/StampOrderHub";
import { PageFailure } from "@/components/ui/QueryState";
import { getStampOrder } from "@/lib/api/stamps";
import { withAccessToken } from "@/lib/dal";
import { queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { alternatePathForStampOrderId } from "@/lib/stamp-entity-resolve";

export default async function StampOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const [{ orderId }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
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

  return <StampOrderHub locale={locale} user={user} order={order.data} />;
}
