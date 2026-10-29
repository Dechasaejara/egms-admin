import Link from "next/link";
import { redirect } from "next/navigation";
import { getStamp, getStampByUid, getStampReturn } from "@/lib/api/stamps";
import { getStampEvents, getStampTimeline } from "@/lib/api/trace";
import type { StampTimelineEntry } from "@/lib/api/types";
import { getOrganization } from "@/lib/api/organizations";
import { getProduct } from "@/lib/api/products";
import { getFacility, listFacilities } from "@/lib/api/facilities";
import { StampLifecyclePanel } from "@/components/stamps/StampLifecyclePanel";
import {
  StampReturnRequestPanel,
  StampReturnWorkflowPanel,
} from "@/components/stamps/StampDetailReturnPanel";
import { stampOrderItemTitle } from "@/components/stamps/StampOrderGrids";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { canApproveStamps, canEnforceCompliance, canManageStamps, canOrderStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";
import { loadStampBatchContext } from "@/lib/stamp-order-context";
import { stampBatchPath, stampBatchesListPath, stampOrderPath } from "@/lib/stamp-nav";
import { stampOrderItemPath } from "@/lib/stamp-order";
import { canRequestReturn } from "@/lib/workflow";

export default async function StampDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { id } = await params;
  const { user } = await requireSession();
  let stamp = await queryRecord((token) => getStamp(token, id));
  if (!stamp.ok && stamp.error.status === 404) {
    const byUid = await queryRecord((token) => getStampByUid(token, decodeURIComponent(id)));
    if (byUid.ok) {
      if (byUid.data.id && byUid.data.id !== id) redirect(`/inventory/${byUid.data.id}`);
      stamp = byUid;
    }
  }
  if (!stamp.ok) {
    return <PageFailure locale={locale} error={stamp.error} />;
  }

  const item = stamp.data;
  const orgId = item.organizationId;
  const productId = item.productId;
  const facilityId = item.facilityId;
  const [organization, product, facility, facilities, batchContext, stampReturn] =
    await Promise.all([
    orgId ? queryRecord((token) => getOrganization(token, orgId)) : null,
    productId ? queryRecord((token) => getProduct(token, productId)) : null,
    facilityId ? queryRecord((token) => getFacility(token, facilityId)) : null,
    orgId ? query((token) => listFacilities(token, orgId)) : { ok: true as const, data: [] },
    item.batchId
      ? query((token) => loadStampBatchContext(token, item.batchId!))
      : Promise.resolve({ ok: true as const, data: null }),
    item.returnId
      ? queryRecord((token) => getStampReturn(token, item.returnId!))
      : null,
  ]);
  const canManage = canManageStamps(user);
  const [timeline, events] = await Promise.all([
    query((token) => getStampTimeline(token, item.id)),
    canApproveStamps(user)
      ? query((token) => getStampEvents(token, item.id))
      : Promise.resolve(null),
  ]);
  const batchNav = batchContext.ok ? batchContext.data : null;
  const batchHref = item.batchId ? stampBatchPath(item.batchId) : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        title={item.uid?.trim() ? item.uid : t(locale, "stamps.uidHidden")}
        status={item.status}
        meta={
          <>
            <span className="font-mono">{item.id.slice(0, 8)}</span>
            {batchNav?.order ? (
              <Link href={stampOrderPath(batchNav.order.id)} className="page-crumb-link">
                {batchNav.order.orderNumber ?? t(locale, "stamps.order")}
              </Link>
            ) : null}
            {batchNav?.order && batchNav.line ? (
              <span className="text-ink-soft">{stampOrderItemTitle(locale, batchNav.line)}</span>
            ) : null}
            <span>
              {t(locale, "common.created")} {formatDate(item.createdAt, locale)}
            </span>
          </>
        }
      />

      <DetailLayout
        main={
          <>
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "common.uid")}
                value={item.uid?.trim() ? item.uid : t(locale, "stamps.uidHidden")}
                mono={Boolean(item.uid?.trim())}
              />
              <DetailField
                label={t(locale, "common.batch")}
                value={
                  item.batchId ? (
                    batchHref ? (
                      <Link href={batchHref} className="page-crumb-link font-mono">
                        {batchNav?.batch.batchNumber ?? item.batchId}
                      </Link>
                    ) : (
                      item.batchId
                    )
                  ) : undefined
                }
                mono={!batchHref}
              />
              {batchNav?.order ? (
                <DetailField
                  label={t(locale, "stamps.order")}
                  value={
                    <Link href={stampOrderPath(batchNav.order.id)} className="page-crumb-link">
                      {batchNav.order.orderNumber ?? batchNav.order.id.slice(0, 8)}
                    </Link>
                  }
                />
              ) : null}
              {batchNav?.order && batchNav.line ? (
                <DetailField
                  label={t(locale, "stamps.line")}
                  value={stampOrderItemTitle(locale, batchNav.line)}
                />
              ) : null}
              <DetailField
                label={t(locale, "common.product")}
                value={
                  item.productId ? (
                    product?.ok ? (
                      <Link href={`/catalog/${item.productId}`} className="ui-link">
                        <BilingualName
                          en={product.data.nameEn}
                          am={product.data.nameAm}
                          locale={locale}
                        />
                      </Link>
                    ) : (
                      item.productId
                    )
                  ) : undefined
                }
                mono={!product?.ok}
              />
              <DetailField
                label={t(locale, "common.organization")}
                value={
                  orgId ? (
                    organization?.ok ? (
                      <Link href={`/organizations/${orgId}`} className="ui-link">
                        <BilingualName
                          en={organization.data.legalNameEn}
                          am={organization.data.legalNameAm}
                          locale={locale}
                        />
                      </Link>
                    ) : (
                      orgId
                    )
                  ) : undefined
                }
                mono={!organization?.ok}
              />
              <DetailField
                label={t(locale, "common.facility")}
                value={
                  item.facilityId ? (
                    facility?.ok ? (
                      <Link href={`/facilities/${item.facilityId}`} className="ui-link">
                        <BilingualName
                          en={facility.data.nameEn}
                          am={facility.data.nameAm}
                          locale={locale}
                        />
                      </Link>
                    ) : (
                      item.facilityId
                    )
                  ) : undefined
                }
                mono={!facility?.ok}
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(item.createdAt, locale)}
              />
              <DetailField
                label={t(locale, "inventory.affixedAt")}
                value={formatDate(item.affixedAt, locale)}
              />
              <DetailField
                label={t(locale, "inventory.activatedAt")}
                value={formatDate(item.activatedAt, locale)}
              />
            </DetailFieldGrid>
          </DetailPanel>
          <DetailPanel title={t(locale, "ops.timeline")}>
            <TimelineList
              locale={locale}
              rows={timeline.ok ? asTimeline(timeline.data) : []}
              empty={timeline.ok ? t(locale, "ops.emptyTimeline") : timeline.error.message}
            />
          </DetailPanel>
          {events ? (
            <DetailPanel title={t(locale, "ops.events")}>
              {events.ok ? (
                <TimelineList
                  locale={locale}
                  rows={asTimeline(events.data)}
                  empty={t(locale, "ops.emptyTimeline")}
                />
              ) : (
                <p className="text-sm text-ink-soft">
                  {events.error.code === "SCYLLA_NOT_CONFIGURED"
                    ? t(locale, "apiError.SCYLLA_NOT_CONFIGURED")
                    : events.error.message}
                </p>
              )}
            </DetailPanel>
          ) : null}
          </>
        }
        aside={
          <>
            <StampLifecyclePanel
              locale={locale}
              stampId={item.id}
              status={item.status}
              canManage={canManage}
              canApprove={canApproveStamps(user) || canEnforceCompliance(user)}
              canOrder={canOrderStamps(user)}
            />
            {canRequestReturn(item.status) && orgId && canOrderStamps(user) ? (
              <StampReturnRequestPanel
                locale={locale}
                stampId={item.id}
                organizationId={orgId}
                facilities={facilities.ok ? facilities.data : []}
              />
            ) : null}
            {item.returnId ? (
              <StampReturnWorkflowPanel
                locale={locale}
                user={user}
                returnId={item.returnId}
                returnStatus={stampReturn?.ok ? stampReturn.data.status : undefined}
              />
            ) : null}
          </>
        }
      />
    </>
  );
}

function asTimeline(
  value: StampTimelineEntry[] | { data?: StampTimelineEntry[] },
): StampTimelineEntry[] {
  if (Array.isArray(value)) return value;
  return value.data ?? [];
}

function TimelineList({
  locale,
  rows,
  empty,
}: {
  locale: Awaited<ReturnType<typeof getLocale>>;
  rows: StampTimelineEntry[];
  empty: string;
}) {
  if (!rows.length) return <p className="text-sm text-ink-soft">{empty}</p>;
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((row, index) => (
        <li key={row.id ?? `${row.eventType ?? row.type ?? "event"}-${index}`}>
          <span className="font-medium">{row.eventType ?? row.type ?? row.status ?? "—"}</span>
          {" · "}
          {formatDate(row.occurredAt ?? row.at ?? row.createdAt, locale)}
          {row.summary || row.note ? ` · ${row.summary ?? row.note}` : ""}
        </li>
      ))}
    </ul>
  );
}
