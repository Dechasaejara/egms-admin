import { notFound } from "next/navigation";
import { StampOrderHub } from "@/components/stamps/StampOrderHub";
import { PageFailure } from "@/components/ui/QueryState";
import { getStampOrder } from "@/lib/api/stamps";
import { requireSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { queryRecord } from "@/lib/query";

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
    if (order.error.status === 404) notFound();
    return <PageFailure locale={locale} error={order.error} />;
  }

  return <StampOrderHub locale={locale} user={user} order={order.data} />;
}
