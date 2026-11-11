import { notFound, redirect } from "next/navigation";
import { getStampBatch } from "@/lib/api/stamps";
import { getUidBatch } from "@/lib/api/uid";
import { ForbiddenState } from "@/components/ui/QueryState";
import { canReadUid } from "@/lib/auth/permissions";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { getStampOrder } from "@/lib/api/stamps";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";
import { isUuid } from "@/lib/uid-batch";

export default async function LegacyUidBatchDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

    if (!isUuid(id)) notFound();

  const uidBatch = await query((token) => getUidBatch(token, id));
  if (uidBatch.ok) {
    redirect(stampJobPath(id));
  }

  const stampBatch = await query((token) => getStampBatch(token, id));
  if (stampBatch.ok) {
    redirect(stampBatchPath(id));
  }

  const stampOrder = await query((token) => getStampOrder(token, id));
  if (stampOrder.ok) {
    redirect(stampOrderPath(id));
  }

  notFound();
}
