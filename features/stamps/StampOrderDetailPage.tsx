import "server-only";

import { notFound, redirect } from "next/navigation";
import type { AuthUser } from "@/lib/api/types";
import { canReadStamps } from "@/lib/auth/permissions";
import { StampOrderHub } from "@/features/stamps/components/StampOrderHub";
import { getStampOrderForFeature } from "@/features/stamps/api";
import { parseStampOrderDetailUrlQuery } from "@/features/stamps/list-query";
import { PageFailure } from "@/components/ui/QueryState";
import { ForbiddenState } from "@/components/ui/QueryState";
import { withAccessToken } from "@/lib/dal";
import { queryRecord, type FeatureResult } from "@/lib/query";
import { alternatePathForStampOrderId } from "@/features/stamps/lib/stamp-entity-resolve";
import type { StampOrder } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";
import type { ListPaginationParams } from "@/lib/list-pagination";

type StampOrderDetailModel = {
  order: StampOrder;
  pagination: ListPaginationParams;
  stampBatchId?: string;
};

async function loadStampOrderDetailModel(
  actor: AuthUser,
  orderId: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampOrderDetailModel> | { kind: "redirect"; href: string } | { kind: "missing" }> {
  if (!canReadStamps(actor)) return { kind: "forbidden" };

  const { pagination, stampBatchId } = parseStampOrderDetailUrlQuery(params);
  const order = await queryRecord((token) => getStampOrderForFeature(token, orderId));
  if (!order.ok) {
    if (order.error.status === 404) {
      const alternate = await withAccessToken((token) =>
        alternatePathForStampOrderId(token, orderId),
      );
      if (alternate) return { kind: "redirect", href: alternate };
      return { kind: "missing" };
    }
    return { kind: "error", error: order.error };
  }

  return {
    kind: "ok",
    data: {
      order: order.data,
      pagination,
      stampBatchId,
    },
  };
}

export async function StampOrderDetailPage({
  locale,
  actor,
  orderId,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  orderId: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadStampOrderDetailModel(actor, orderId, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "redirect") redirect(model.href);
  if (model.kind === "missing") notFound();
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <StampOrderHub
      locale={locale}
      user={actor}
      order={model.data.order}
      pagination={model.data.pagination}
      stampBatchId={model.data.stampBatchId}
    />
  );
}
