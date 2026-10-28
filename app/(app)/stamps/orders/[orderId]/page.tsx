import { notFound, redirect } from "next/navigation";
import { StampOrderHub } from "@/components/stamps/StampOrderHub";
import { PageFailure } from "@/components/ui/QueryState";
import { getStampOrder } from "@/lib/api/stamps";
import { requireSession, withAccessToken } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";
import { alternatePathForStampOrderId } from "@/lib/stamp-entity-resolve";

export default async function StampOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  const { orderId } = await params;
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
