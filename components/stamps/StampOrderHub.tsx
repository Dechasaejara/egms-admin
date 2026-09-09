import Link from "next/link";
import {
  approveStampOrderAction,
  cancelStampOrderAction,
  rejectStampOrderAction,
  reviewStampOrderAction,
  submitStampOrderAction,
} from "@/lib/actions/stamps";
import { listStamps } from "@/lib/api/stamps";
import { getOrganization } from "@/lib/api/organizations";
import type { StampOrder } from "@/lib/api/types";
import { GeneratedStampsGrid } from "@/components/stamps/GeneratedStampsGrid";
import {
  StampBreadcrumb,
  StampHierarchyRail,
} from "@/components/stamps/StampHierarchyRail";
import { BilingualName } from "@/components/ui/Bilingual";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionFailure } from "@/components/ui/QueryState";
import { WorkflowForm } from "@/components/ui/WorkflowForm";
import {
  canApproveStamps,
  canOrderStamps,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { filterStampsForOrder } from "@/lib/stamp-order";
import { stampBatchesListPath, stampHierarchyCrumbs } from "@/lib/stamp-nav";
import { batchesFromStampOrder } from "@/lib/uid-batch";
import {
  normalizeStatus,
  remainingIssueQty,
  stampOrderActions,
} from "@/lib/workflow";

export async function StampOrderHub({
  locale,
  user,
  order,
}: {
  locale: Locale;
  user: AuthUser;
  order: StampOrder;
}) {
  const organization = order.organizationId
    ? await queryRecord((token) => getOrganization(token, order.organizationId))
    : null;
  const actions = stampOrderActions(order.status);
  const orderer = canOrderStamps(user);
  const approver = canApproveStamps(user);
  const batches = batchesFromStampOrder(order);
  const stamps = order.organizationId
    ? await query((token) =>
        listStamps(token, order.organizationId).then((rows) =>
          filterStampsForOrder(rows, order),
        ),
      )
    : { ok: true as const, data: [] };
  const remainingTotal = batches.reduce((sum, batch) => sum + remainingIssueQty(batch), 0);
  const issuedTotal = batches.reduce(
    (sum, batch) => sum + (batch.issuedQuantity ?? 0),
    0,
  );
  const approved = normalizeStatus(order.status) === "APPROVED";
  const crumbs = stampHierarchyCrumbs(locale, { order, focus: "order" });

  return (
    <>
      <StampBreadcrumb locale={locale} crumbs={crumbs} />
      <PageHeader
        locale={locale}
        title={order.orderNumber ?? t(locale, "stamps.order")}
        description={order.notes}
        status={order.status}
        breadcrumb={false}
        meta={
          <>
            {organization?.ok ? (
              <Link href={`/organizations/${order.organizationId}`} className="text-brand">
                <BilingualName
                  en={organization.data.legalNameEn}
                  am={organization.data.legalNameAm}
                  locale={locale}
                />
              </Link>
            ) : (
              <span className="font-mono">{order.organizationId.slice(0, 8)}</span>
            )}
            {order.facility ? (
              <Link href={`/facilities/${order.facilityId}`} className="text-brand">
                <BilingualName
                  en={order.facility.nameEn}
                  am={order.facility.nameAm}
                  locale={locale}
                />
              </Link>
            ) : order.facilityId ? (
              <span className="font-mono">{order.facilityId.slice(0, 8)}</span>
            ) : null}
          </>
        }
      />
      <StampHierarchyRail locale={locale} crumbs={crumbs} />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField
                  label={t(locale, "common.organization")}
                  value={
                    organization?.ok ? (
                      <Link href={`/organizations/${order.organizationId}`} className="text-brand">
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
                  label={t(locale, "common.facility")}
                  value={
                    order.facility ? (
                      <Link href={`/facilities/${order.facilityId}`} className="text-brand">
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
                  label={t(locale, "common.requestedDelivery")}
                  value={formatDate(order.requestedDeliveryDate, locale)}
                />
                <DetailField label={t(locale, "common.created")} value={formatDate(order.createdAt, locale)} />
                <DetailField label={t(locale, "common.updated")} value={formatDate(order.updatedAt, locale)} />
                <DetailField
                  label={t(locale, "inventory.title")}
                  value={formatQty(stamps.ok ? stamps.data.length : 0, locale)}
                />
                <DetailField label={t(locale, "stamps.batches")} value={String(batches.length)} />
                <DetailField
                  label={t(locale, "common.issuedQty")}
                  value={formatQty(issuedTotal, locale)}
                />
                <DetailField
                  label={t(locale, "common.remaining")}
                  value={formatQty(remainingTotal, locale)}
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel
              title={t(locale, "inventory.title")}
              description={t(locale, "stamps.orderInventoryHint")}
            >
              {!stamps.ok ? (
                <SectionFailure locale={locale} error={stamps.error} />
              ) : (
                <GeneratedStampsGrid locale={locale} stamps={stamps.data} />
              )}
            </DetailPanel>

            {approved && remainingTotal <= 0 && batches.length > 0 ? (
              <DetailPanel title={t(locale, "uid.nextStep")}>
                <p className="text-sm text-ink-soft">{t(locale, "stamps.allBatchesIssued")}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link href="/inventory" className="btn btn-primary">
                    {t(locale, "nav.inventory")}
                  </Link>
                  <Link href={stampBatchesListPath()} className="btn btn-ghost">
                    {t(locale, "nav.issueUids")}
                  </Link>
                </div>
              </DetailPanel>
            ) : null}
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "stamps.lifecycle")}
            description={t(locale, "stamps.workflowAside")}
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
                needsReason
              />
            ) : null}
            {approver && actions.approve ? (
              <WorkflowForm
                locale={locale}
                action={approveStampOrderAction.bind(null, order.id)}
                label={t(locale, "actions.approve")}
                needsReason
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
                needsReason
              />
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
