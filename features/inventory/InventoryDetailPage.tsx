import "server-only";

import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getInventoryStampByUidForFeature,
  getInventoryStampForFeature,
  getInventoryStampReturnForFeature,
} from "@/features/inventory/api";
import { getStampEvents, getStampTimeline } from "@/lib/api/trace";
import type { AuthUser, StampTimelineEntry } from "@/lib/api/types";
import { getOrganization } from "@/lib/api/organizations";
import { getProduct } from "@/lib/api/products";
import { getFacility, listFacilities } from "@/lib/api/facilities";
import { StampLifecyclePanel } from "@/features/stamps/components/StampLifecyclePanel";
import { StampPulledNotice } from "@/features/stamps/components/StampPulledNotice";
import { isPrintPoolLockedStampStatus } from "@/lib/factory-print-path";
import {
  StampReturnRequestPanel,
  StampReturnWorkflowPanel,
} from "@/features/stamps/components/StampDetailReturnPanel";
import { stampOrderItemTitle } from "@/features/stamps/components/StampOrderGrids";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@dechasaejara/react";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  canApproveStamps,
  canEnforceCompliance,
  canManageStamps,
  canOrderStamps,
  canReadStamps,
} from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadStampBatchContext } from "@/lib/stamp-order-context";
import { stampBatchPath, stampOrderPath } from "@/lib/stamp-nav";
import { canRequestReturn } from "@/features/workflows/workflow";

export async function InventoryDetailPage({
  locale,
  actor,
  stampId,
}: {
  locale: Locale;
  actor: AuthUser;
  stampId: string;
}) {
  if (!canReadStamps(actor)) return <ForbiddenState locale={locale} />;

  const id = stampId;
  const user = actor;
  let stamp = await queryRecord((token) => getInventoryStampForFeature(token, id));
  if (!stamp.ok && stamp.error.status === 404) {
    const byUid = await queryRecord((token) =>
      getInventoryStampByUidForFeature(token, decodeURIComponent(id)),
    );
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
        ? queryRecord((token) => getInventoryStampReturnForFeature(token, item.returnId!))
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
  const productName = product?.ok
    ? locale === "am"
      ? product.data.nameAm || product.data.nameEn
      : product.data.nameEn
    : undefined;
  const organizationName = organization?.ok
    ? locale === "am"
      ? organization.data.legalNameAm || organization.data.legalNameEn
      : organization.data.legalNameEn
    : undefined;
  const subtitle = [productName, organizationName].filter(Boolean).join(" · ");
  const uidTitle = item.uid?.trim() ? item.uid : t(locale, "stamps.uidHidden");
  const entityCode = item.uid?.trim()
    ? item.uid.length > 12
      ? `${item.uid.slice(0, 8)}…`
      : item.uid
    : item.id.slice(0, 8);
  const timelineRows = timeline.ok ? asTimeline(timeline.data) : [];
  const showReturnRequest =
    canRequestReturn(item.status) && orgId && canOrderStamps(user);
  const showReturnWorkflow = Boolean(item.returnId);

  return (
    <div className="inventory-record">
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/inventory"
        parentLabel={t(locale, "inventory.title")}
        currentLabel={uidTitle}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="stamp"
        ariaLabel={t(locale, "common.entitySummary")}
        title={
          <span className="font-mono">{uidTitle}</span>
        }
        subtitle={subtitle || undefined}
        status={item.status}
        meta={[
          {
            id: "order",
            label: t(locale, "stamps.order"),
            value: batchNav?.order ? (
              <Link href={stampOrderPath(batchNav.order.id)} className="ui-link">
                {batchNav.order.orderNumber ?? batchNav.order.id.slice(0, 8)}
              </Link>
            ) : undefined,
            icon: "record",
          },
          {
            id: "batch",
            label: t(locale, "common.batch"),
            value: item.batchId ? (
              batchHref ? (
                <Link href={batchHref} className="ui-link font-mono">
                  {batchNav?.batch.batchNumber ?? item.batchId.slice(0, 8)}
                </Link>
              ) : (
                item.batchId.slice(0, 8)
              )
            ) : undefined,
            icon: "inventory",
            mono: true,
          },
          {
            id: "product",
            label: t(locale, "common.product"),
            value: productName,
            icon: "product",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(item.createdAt, locale) || "—",
            tone: "primary",
            icon: "calendar",
            tabId: "inventory-overview",
          },
          {
            id: "affixed",
            label: t(locale, "inventory.affixedAt"),
            value: formatDate(item.affixedAt, locale) || "—",
            tone: "blue",
            icon: "stamp",
          },
          {
            id: "activated",
            label: t(locale, "inventory.activatedAt"),
            value: formatDate(item.activatedAt, locale) || "—",
            tone: "gold",
            icon: "check",
          },
          {
            id: "timeline",
            label: t(locale, "ops.timeline"),
            value: timeline.ok ? timelineRows.length : "—",
            tone: "teal",
            icon: "audit",
            tabId: "inventory-timeline",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            {isPrintPoolLockedStampStatus(item.status) ? (
              <StampPulledNotice
                locale={locale}
                status={item.status}
                batchHref={batchHref}
                productionLineId={batchNav?.line?.productionLineId ?? null}
              />
            ) : null}

            <DetailPanel
              id="inventory-overview"
              title={t(locale, "inventory.overviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "inventory.overviewTitle")}
                    description={t(locale, "inventory.overviewHint")}
                    icon="stamp"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.uid")}
                        value={uidTitle}
                        mono={Boolean(item.uid?.trim())}
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "common.batch")}
                        value={
                          item.batchId ? (
                            batchHref ? (
                              <Link href={batchHref} className="ui-link font-mono">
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
                          icon="license"
                          label={t(locale, "stamps.order")}
                          value={
                            <Link
                              href={stampOrderPath(batchNav.order.id)}
                              className="ui-link"
                            >
                              {batchNav.order.orderNumber ??
                                batchNav.order.id.slice(0, 8)}
                            </Link>
                          }
                        />
                      ) : null}
                      {batchNav?.order && batchNav.line ? (
                        <DetailField
                          icon="line"
                          label={t(locale, "stamps.line")}
                          value={stampOrderItemTitle(locale, batchNav.line)}
                        />
                      ) : null}
                      <DetailField
                        icon="product"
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
                        icon="org"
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
                        icon="facility"
                        label={t(locale, "common.facility")}
                        value={
                          item.facilityId ? (
                            facility?.ok ? (
                              <Link
                                href={`/facilities/${item.facilityId}`}
                                className="ui-link"
                              >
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
                        icon="audit"
                        label={t(locale, "common.created")}
                        value={formatDate(item.createdAt, locale)}
                      />
                      <DetailField
                        icon="stamp"
                        label={t(locale, "inventory.affixedAt")}
                        value={formatDate(item.affixedAt, locale)}
                      />
                      <DetailField
                        icon="check"
                        label={t(locale, "inventory.activatedAt")}
                        value={formatDate(item.activatedAt, locale)}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "inventory.lifecycle")}
                    description={t(locale, "inventory.lifecycleHint")}
                    steps={[
                      {
                        id: "created",
                        label: t(locale, "common.created"),
                        at: item.createdAt,
                      },
                      {
                        id: "affixed",
                        label: t(locale, "inventory.affixedAt"),
                        at: item.affixedAt,
                      },
                      {
                        id: "activated",
                        label: t(locale, "inventory.activatedAt"),
                        at: item.activatedAt,
                      },
                    ]}
                    status={item.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(item.status ?? "")}</strong>
                      </>
                    }
                  >
                    <StampLifecyclePanel
                      locale={locale}
                      stampId={item.id}
                      status={item.status}
                      canManage={canManage}
                      canApprove={
                        canApproveStamps(user) || canEnforceCompliance(user)
                      }
                      canOrder={canOrderStamps(user)}
                    />
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="inventory-timeline"
              title={t(locale, "ops.timeline")}
              tabIcon="audit"
              recordsLabel={
                timeline.ok
                  ? t(locale, "common.recordsShown", {
                      count: String(timelineRows.length),
                    })
                  : undefined
              }
            >
              <TimelineList
                locale={locale}
                rows={timelineRows}
                empty={
                  timeline.ok ? t(locale, "ops.emptyTimeline") : timeline.error.message
                }
              />
            </DetailTabTableCard>

            {events ? (
              <DetailTabTableCard
                id="inventory-events"
                title={t(locale, "ops.events")}
                tabIcon="audit"
                recordsLabel={
                  events.ok
                    ? t(locale, "common.recordsShown", {
                        count: String(asTimeline(events.data).length),
                      })
                    : undefined
                }
              >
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
              </DetailTabTableCard>
            ) : null}

            {showReturnRequest || showReturnWorkflow ? (
              <DetailTabTableCard
                id="inventory-returns"
                title={t(locale, "inventory.returns")}
                tabIcon="refresh"
              >
                <div className="grid gap-4">
                  {showReturnRequest && orgId ? (
                    <StampReturnRequestPanel
                      locale={locale}
                      stampId={item.id}
                      organizationId={orgId}
                      facilities={facilities.ok ? facilities.data : []}
                    />
                  ) : null}
                  {showReturnWorkflow && item.returnId ? (
                    <StampReturnWorkflowPanel
                      locale={locale}
                      user={user}
                      returnId={item.returnId}
                      returnStatus={stampReturn?.ok ? stampReturn.data.status : undefined}
                    />
                  ) : null}
                </div>
              </DetailTabTableCard>
            ) : null}
          </>
        }
      />
    </div>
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
  locale: Locale;
  rows: StampTimelineEntry[];
  empty: string;
}) {
  if (!rows.length) return <p className="stamp-timeline-empty">{empty}</p>;
  return (
    <ol className="stamp-timeline">
      {rows.map((row, index) => {
        const note = row.summary ?? row.note;
        return (
          <li
            key={row.id ?? `${row.eventType ?? row.type ?? "event"}-${index}`}
            className="stamp-timeline-item"
          >
            <span className="stamp-timeline-rail" aria-hidden>
              <span className="stamp-timeline-mark" />
              <span className="stamp-timeline-line" />
            </span>
            <div className="stamp-timeline-card">
              <p className="stamp-timeline-title">
                {row.eventType ?? row.type ?? row.status ?? "—"}
              </p>
              <p className="stamp-timeline-time">
                {formatDate(row.occurredAt ?? row.at ?? row.createdAt, locale)}
              </p>
              {note ? <p className="stamp-timeline-note">{note}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}