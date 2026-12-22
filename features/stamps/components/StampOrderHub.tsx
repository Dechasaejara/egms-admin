import Link from "next/link";
import {
  approveStampOrderAction,
  cancelStampOrderAction,
  rejectStampOrderAction,
  reviewStampOrderAction,
  submitStampOrderAction,
} from "@/lib/actions/stamps";
import { getOrganization } from "@/lib/api/organizations";
import type { StampOrder } from "@/lib/api/types";
import { StampOrderInventoryPanel } from "@/features/stamps/components/StampOrderInventoryPanel";
import {
  StampOrderAllBatchesGrid,
  StampOrderItemsGrid,
} from "@/features/stamps/components/StampOrderGrids";
import { UidAutoGeneratePanel } from "@/features/stamps/components/UidAutoGeneratePanel";
import { UidBatchCard } from "@/features/stamps/components/UidBatchGenerateForm";
import { listUidPolicies } from "@/lib/api/uid";
import { StampHierarchyRail } from "@/features/stamps/components/StampHierarchyRail";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
} from "@/components/ds-next";
import { BilingualName } from "@/components/ui/Bilingual";
import { ButtonLink } from "@/components/ui/Button";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleNextStep } from "@/components/ui/LifecycleAside";
import { SectionFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canApproveStamps,
  canCreateUid,
  canOrderStamps,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { formatDate, formatQty, titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { query, queryRecord } from "@/lib/query";
import { inventoryListHref } from "@/features/inventory/components/InventoryListTabNav";
import {
  stampBatchesListPath,
  stampHierarchyCrumbs,
  stampOrderPath,
  stampOrdersListPath,
} from "@/lib/stamp-nav";
import { findStampOrderLineForBatch } from "@/lib/stamp-order";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { batchesFromStampOrder, enrichStampBatchForMatching } from "@/lib/uid-batch";
import { matchingUidPolicies, pickUidPolicy } from "@/lib/uid-policy";
import {
  normalizeStatus,
  remainingIssueQty,
  stampOrderActions,
} from "@/features/workflows/workflow";
import { StampOrderAutoGenerationPanel } from "@/features/stamps/components/StampOrderAutoGenerationPanel";
import { StampGenerationHeaderSlot } from "@/features/stamps/components/StampGenerationHeaderSlot";

export async function StampOrderHub({
  locale,
  user,
  order,
  pagination,
  stampBatchId,
}: {
  locale: Locale;
  user: AuthUser;
  order: StampOrder;
  pagination: ListPaginationParams;
  stampBatchId?: string;
}) {
  const organization = order.organizationId
    ? await queryRecord((token) => getOrganization(token, order.organizationId))
    : null;
  const actions = stampOrderActions(order.status);
  const orderer = canOrderStamps(user);
  const approver = canApproveStamps(user);
  const generator = canCreateUid(user);
  const items = order.items ?? [];
  const batches = batchesFromStampOrder(order);
  const policies = await query((token) => listUidPolicies(token, { status: "ACTIVE" }));
  const activePolicies = policies.ok ? policies.data : [];
  const issuableBatches: IssuableStampBatch[] = batches
    .filter((batch) => remainingIssueQty(batch) > 0)
    .map((batch) => {
      const line = findStampOrderLineForBatch(order, batch);
      return enrichStampBatchForMatching(batch, order, line);
    });
  const remainingTotal = batches.reduce((sum, batch) => sum + remainingIssueQty(batch), 0);
  const issuedTotal = batches.reduce(
    (sum, batch) => sum + (batch.issuedQuantity ?? 0),
    0,
  );
  const approved = normalizeStatus(order.status) === "APPROVED";
  const headerBatches: IssuableStampBatch[] = batches.map((batch) => {
    const line = findStampOrderLineForBatch(order, batch);
    return enrichStampBatchForMatching(batch, order, line);
  });
  const crumbs = stampHierarchyCrumbs(locale, { order, focus: "order" });

  const entityCode = order.orderNumber ?? order.id.slice(0, 8);
  const orgSubtitle = organization?.ok ? (
    <Link href={`/organizations/${order.organizationId}`} className="ui-link">
      <BilingualName
        en={organization.data.legalNameEn}
        am={organization.data.legalNameAm}
        locale={locale}
      />
    </Link>
  ) : (
    <span className="font-mono">{order.organizationId.slice(0, 8)}</span>
  );

  return (
    <>
      <DetailBreadcrumbBar
        backHref={stampOrdersListPath()}
        parentLabel={t(locale, "stamps.title")}
        currentLabel={entityCode}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />
      <DetailHeroCard
        locale={locale}
        icon="stamp"
        ariaLabel={t(locale, "common.entitySummary")}
        title={order.orderNumber ?? t(locale, "stamps.order")}
        subtitle={order.notes || orgSubtitle}
        verified={approved}
        verifiedLabel={t(locale, "common.verified")}
        status={order.status}
        meta={[
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: orgSubtitle,
            icon: "org",
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: order.facility ? (
              <Link href={`/facilities/${order.facilityId}`} className="ui-link">
                <BilingualName
                  en={order.facility.nameEn}
                  am={order.facility.nameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              order.facilityId?.slice(0, 8)
            ),
            icon: "facility",
            mono: !order.facility,
          },
          {
            id: "delivery",
            label: t(locale, "common.requestedDelivery"),
            value: formatDate(order.requestedDeliveryDate, locale),
            icon: "calendar",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(order.createdAt, locale),
            icon: "audit",
          },
        ]}
      />
      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "items",
            label: t(locale, "stamps.items"),
            value: items.length,
            tone: "primary",
            icon: "record",
            tabId: "stamp-order-items",
          },
          {
            id: "batches",
            label: t(locale, "stamps.batches"),
            value: batches.length,
            tone: "blue",
            icon: "inventory",
            tabId: "stamp-order-batches",
          },
          {
            id: "issued",
            label: t(locale, "common.issuedQty"),
            value: formatQty(issuedTotal, locale),
            tone: "gold",
            icon: "check",
            tabId: "stamp-order-inventory",
          },
          {
            id: "remaining",
            label: t(locale, "common.remaining"),
            value: formatQty(remainingTotal, locale),
            tone: "teal",
            icon: "uid",
            tabId: "stamp-order-batches",
          },
        ]}
      />
      <StampGenerationHeaderSlot
        locale={locale}
        batches={headerBatches}
        approved={approved}
        preferredBatchId={stampBatchId}
      />
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="stamp-order-overview"
              title={t(locale, "stamps.overviewTitle")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "stamps.overviewTitle")}
                    description={t(locale, "stamps.overviewHint")}
                    icon="stamp"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="org"
                        label={t(locale, "common.organization")}
                        value={
                          organization?.ok ? (
                            <Link
                              href={`/organizations/${order.organizationId}`}
                              className="ui-link"
                            >
                              <BilingualName
                                en={organization.data.legalNameEn}
                                am={organization.data.legalNameAm}
                                locale={locale}
                              />
                            </Link>
                          ) : (
                            order.organizationId
                          )
                        }
                        mono={!organization?.ok}
                      />
                      <DetailField
                        icon="facility"
                        label={t(locale, "common.facility")}
                        value={
                          order.facility ? (
                            <Link
                              href={`/facilities/${order.facilityId}`}
                              className="ui-link"
                            >
                              <BilingualName
                                en={order.facility.nameEn}
                                am={order.facility.nameAm}
                                locale={locale}
                              />
                            </Link>
                          ) : (
                            order.facilityId
                          )
                        }
                        mono={!order.facility}
                      />
                      <DetailField
                        icon="calendar"
                        label={t(locale, "common.requestedDelivery")}
                        value={formatDate(order.requestedDeliveryDate, locale)}
                      />
                      <DetailField
                        icon="audit"
                        label={t(locale, "common.created")}
                        value={formatDate(order.createdAt, locale)}
                      />
                      <DetailField
                        icon="refresh"
                        label={t(locale, "common.updated")}
                        value={formatDate(order.updatedAt, locale)}
                      />
                      <DetailField
                        icon="inventory"
                        label={t(locale, "common.issuedQty")}
                        value={formatQty(issuedTotal, locale)}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.remaining")}
                        value={formatQty(remainingTotal, locale)}
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "stamps.batches")}
                        value={String(batches.length)}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "stamps.lifecycle")}
                    description={t(locale, "stamps.workflowAside")}
                    steps={[
                      {
                        id: "created",
                        label: t(locale, "common.created"),
                        at: order.createdAt,
                      },
                      {
                        id: "updated",
                        label: t(locale, "common.updated"),
                        at: order.updatedAt,
                      },
                    ]}
                    status={order.status}
                    statusMessage={
                      <>
                        {t(locale, "stamps.statusCurrently")}{" "}
                        <strong>{titleCase(order.status ?? "")}</strong>
                      </>
                    }
                  >
                    {orderer && actions.submit ? (
                      <WorkflowForm
                        locale={locale}
                        action={submitStampOrderAction.bind(null, order.id)}
                        label={t(locale, "actions.submit")}
                        variant="ghost"
                      />
                    ) : null}
                    {approver && actions.review ? (
                      <WorkflowForm
                        locale={locale}
                        action={reviewStampOrderAction.bind(null, order.id)}
                        label={t(locale, "actions.review")}
                        reasonField={false}
                      />
                    ) : null}
                    {approver && actions.approve ? (
                      <WorkflowForm
                        locale={locale}
                        action={approveStampOrderAction.bind(null, order.id)}
                        label={t(locale, "actions.approve")}
                        reasonField={false}
                      />
                    ) : null}
                    {approver && actions.reject ? (
                      <WorkflowForm
                        locale={locale}
                        action={rejectStampOrderAction.bind(null, order.id)}
                        label={t(locale, "actions.reject")}
                        variant="danger"
                        needsReason
                      />
                    ) : null}
                    {orderer && actions.cancel ? (
                      <WorkflowForm
                        locale={locale}
                        action={cancelStampOrderAction.bind(null, order.id)}
                        label={t(locale, "actions.cancel")}
                        variant="danger"
                        reasonField={false}
                      />
                    ) : null}
                    {!approved && generator ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "stamps.generateAfterApprove")}
                        </p>
                      </LifecycleNextStep>
                    ) : null}
                    {approved && generator && issuableBatches.length > 0 ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "uid.batchesGenerateHint")}
                        </p>
                      </LifecycleNextStep>
                    ) : null}
                    {approved && remainingTotal <= 0 && batches.length > 0 ? (
                      <LifecycleNextStep>
                        <p className="text-sm text-ink-soft">
                          {t(locale, "stamps.allBatchesIssued")}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <ButtonLink
                            href={inventoryListHref("stamps", {
                              organizationId: order.organizationId,
                              batchId: stampBatchId || batches[0]?.id,
                            })}
                            variant="primary"
                          >
                            {t(locale, "nav.inventory")}
                          </ButtonLink>
                          <ButtonLink href={stampBatchesListPath()} variant="ghost">
                            {t(locale, "nav.issueUids")}
                          </ButtonLink>
                        </div>
                      </LifecycleNextStep>
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="stamp-order-items"
              title={t(locale, "stamps.items")}
              description={t(locale, "stamps.itemsHint")}
              tabIcon="record"
              recordsLabel={t(locale, "common.recordsShown", {
                count: String(items.length),
              })}
            >
              <StampOrderItemsGrid locale={locale} items={items} />
            </DetailTabTableCard>

            <StampOrderAutoGenerationPanel locale={locale} order={order} />

            <DetailTabTableCard
              id="stamp-order-batches"
              title={t(locale, "stamps.batches")}
              description={t(locale, "stamps.childGridHint")}
              tabIcon="inventory"
              recordsLabel={t(locale, "common.recordsShown", {
                count: String(batches.length),
              })}
            >
              {approved && batches.length === 0 ? (
                <p className="px-6 py-4 text-sm text-ink-soft">
                  {t(locale, "stamps.batchesPending")}
                </p>
              ) : null}
              <StampOrderAllBatchesGrid locale={locale} order={order} batches={batches} />
            </DetailTabTableCard>

            {approved && generator && hasAdminSystem(user) ? (
              <UidAutoGeneratePanel locale={locale} />
            ) : null}

            {approved && generator && issuableBatches.length > 0 ? (
              <DetailPanel
                title={t(locale, "stamps.generateUids")}
                description={t(locale, "stamps.generateHint")}
              >
                {!policies.ok ? (
                  <SectionFailure locale={locale} error={policies.error} />
                ) : (
                  <ul className="space-y-4">
                    {issuableBatches.map((batch) => {
                      const matched = matchingUidPolicies(batch, activePolicies);
                      const defaultPolicyId = pickUidPolicy(matched)?.id;
                      return (
                        <UidBatchCard
                          key={batch.id}
                          locale={locale}
                          batch={batch}
                          policies={activePolicies}
                          defaultPolicyId={defaultPolicyId}
                          canGenerate={generator}
                          returnPath={stampOrderPath(order.id)}
                        />
                      );
                    })}
                  </ul>
                )}
              </DetailPanel>
            ) : null}

            <DetailTabTableCard
              id="stamp-order-inventory"
              title={t(locale, "inventory.title")}
              description={t(locale, "stamps.orderInventoryHint")}
              tabIcon="inventory"
            >
              <StampOrderInventoryPanel
                locale={locale}
                order={order}
                pagination={pagination}
                stampBatchId={stampBatchId}
              />
            </DetailTabTableCard>
          </>
        }
      />
    </>
  );
}
