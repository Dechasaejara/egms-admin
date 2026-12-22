"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { createStampReturnAction } from "@/lib/actions/stamps";
import { StampTransitionBulkForm } from "@/features/stamps/components/StampTransitionForm";
import { StampReturnFields } from "@/features/stamps/forms/StampReturnFields";
import { BilingualName } from "@/components/ui/Bilingual";
import type { DataGridCreate, DataGridServerPagination } from "@/components/ui/DataGrid";
import { DataGrid } from "@/components/ui/DataGrid";
import { FormGrid, FormGridRow, formGridClass } from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useGridSelection } from "@/components/ui/useGridSelection";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { LIST_GRID_FEATURES, SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { Facility, Stamp } from "@/lib/api/types";
import {
  buildStampGridLookups,
  stampGridSearchText,
  stampGridSortValues,
  type StampGridLookups,
} from "@/lib/stamp-grid";
import { stampBatchPath } from "@/lib/stamp-nav";
import { isPrintPoolLockedStampStatus } from "@/lib/factory-print-path";
import {
  canRequestReturn,
  isControlStampTransition,
  visibleStampTransitions,
  type StampTransitionKind,
} from "@/features/workflows/workflow";

export function StampOpsPanel({
  locale,
  stamps,
  facilities,
  allowedKinds,
  showReturn,
  canManage,
  canApprove = false,
  canOrder = false,
  serverPagination,
  initialPageSize,
  create,
  lookups: lookupsInput,
  toolbar,
  empty,
}: {
  locale: Locale;
  stamps: Stamp[];
  facilities: Facility[];
  allowedKinds?: StampTransitionKind[];
  showReturn?: boolean;
  canManage: boolean;
  canApprove?: boolean;
  canOrder?: boolean;
  create?: DataGridCreate;
  serverPagination?: DataGridServerPagination;
  initialPageSize?: number;
  lookups?: StampGridLookups;
  toolbar?: ReactNode;
  empty?: string;
}) {
  const serverList = Boolean(serverPagination);
  const lookups = useMemo(
    () =>
      lookupsInput ??
      buildStampGridLookups({
        facilities,
      }),
    [facilities, lookupsInput],
  );
  const selectableIds = useMemo(
    () =>
      stamps
        .filter((stamp) => !isPrintPoolLockedStampStatus(stamp.status))
        .map((stamp) => stamp.id),
    [stamps],
  );
  const rowIds = useMemo(() => stamps.map((stamp) => stamp.id), [stamps]);
  const {
    selectedRowIds,
    onSelectionChange,
    afterMutation,
  } = useGridSelection(selectableIds);
  const [resetFiltersNonce, setResetFiltersNonce] = useState(0);

  const selectedStamps = stamps.filter(
    (stamp) =>
      selectedRowIds.includes(stamp.id) && !isPrintPoolLockedStampStatus(stamp.status),
  );
  const statuses = [...new Set(selectedStamps.map((stamp) => stamp.status ?? ""))];
  const mixed = statuses.length > 1;
  const status = statuses[0];
  const legal = visibleStampTransitions(status, {
    canManage,
    canApprove,
    canOrder,
  }).filter((kind) => (allowedKinds ? allowedKinds.includes(kind) : true));
  const forward = legal.filter((kind) => !isControlStampTransition(kind));
  const control = legal.filter((kind) => isControlStampTransition(kind));

  function onTransitionSuccess() {
    afterMutation();
    setResetFiltersNonce((value) => value + 1);
  }

  const returnOrganizationId = selectedStamps[0]?.organizationId;
  const returnEligible =
    showReturn &&
    selectedStamps.length > 0 &&
    !mixed &&
    canRequestReturn(status) &&
    Boolean(returnOrganizationId) &&
    selectedStamps.every((stamp) => stamp.organizationId === returnOrganizationId);

  const returnCreate: DataGridCreate | undefined = returnEligible
    ? {
        label: t(locale, "inventory.returnTitle"),
        title: t(locale, "inventory.returnTitle"),
        description: t(locale, "inventory.returnSelectionHint", {
          count: selectedStamps.length,
        }),
        form: (
          <MutationForm
            action={createStampReturnAction}
            locale={locale}
            onSuccess={afterMutation}
          >
            <FormGrid className={formGridClass(true)}>
              <FormGridRow>
                <StampReturnFields
                  locale={locale}
                  stampIds={selectedRowIds}
                  organizationId={returnOrganizationId}
                  facilities={facilities}
                />
              </FormGridRow>
              <FormGridRow>
                <SubmitButton locale={locale} variant="ghost" className="w-full sm:w-fit">
                  {t(locale, "common.create")}
                </SubmitButton>
              </FormGridRow>
            </FormGrid>
          </MutationForm>
        ),
      }
    : undefined;

  const gridCreate = create ?? returnCreate;

  const bulkActions =
    selectedRowIds.length && (canManage || canApprove || canOrder) ? (
      mixed ? (
        <p className="text-sm text-bad">{t(locale, "inventory.mixedSelection")}</p>
      ) : (
      <div className="flex flex-wrap items-center gap-2">
        {forward.map((kind) => (
          <StampTransitionBulkForm
            key={kind}
            locale={locale}
            kind={kind}
            stampIds={selectedRowIds}
            onSuccess={onTransitionSuccess}
          />
        ))}
        {control.map((kind) => (
          <StampTransitionBulkForm
            key={kind}
            locale={locale}
            kind={kind}
            stampIds={selectedRowIds}
            onSuccess={onTransitionSuccess}
            variant="danger"
            needsReason
          />
        ))}
      </div>
      )
    ) : null;

  return (
    <div className="space-y-6">
      <DataGrid
        locale={locale}
        create={gridCreate}
        toolbar={toolbar}
        columns={[
          { id: "uid", label: t(locale, "common.uid") },
          {
            id: "organization",
            label: t(locale, "common.organization"),
            filterable: !serverList,
          },
          {
            id: "product",
            label: t(locale, "common.product"),
            filterable: !serverList,
          },
          { id: "batch", label: t(locale, "common.batch") },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            filterable: !serverList,
          },
          { id: "created", label: t(locale, "common.created") },
          {
            id: "status",
            label: t(locale, "common.status"),
            filterable: !serverList,
          },
        ]}
        rows={stamps.map((stamp) => {
          const locked = isPrintPoolLockedStampStatus(stamp.status);
          const org = stamp.organizationId
            ? lookups.organizations[stamp.organizationId]
            : undefined;
          const product = stamp.productId
            ? lookups.products[stamp.productId]
            : undefined;
          const facility = stamp.facilityId
            ? lookups.facilities[stamp.facilityId]
            : undefined;
          return [
            <span key={`${stamp.id}-uid`} className="font-mono">
              {stamp.uid?.trim() ? stamp.uid : t(locale, "stamps.uidHidden")}
            </span>,
            stamp.organizationId ? (
              org ? (
                <Link
                  key={`${stamp.id}-org`}
                  href={`/organizations/${stamp.organizationId}`}
                  className="ui-link"
                >
                  <BilingualName
                    en={org.legalNameEn}
                    am={org.legalNameAm}
                    locale={locale}
                  />
                </Link>
              ) : (
                <span key={`${stamp.id}-org`} className="font-mono">
                  {stamp.organizationId.slice(0, 8)}
                </span>
              )
            ) : (
              "—"
            ),
            stamp.productId ? (
              product ? (
                <Link
                  key={`${stamp.id}-product`}
                  href={`/catalog/${stamp.productId}`}
                  className="ui-link"
                >
                  <BilingualName
                    en={product.nameEn}
                    am={product.nameAm}
                    locale={locale}
                  />
                </Link>
              ) : (
                <span key={`${stamp.id}-product`} className="font-mono">
                  {stamp.productId.slice(0, 8)}
                </span>
              )
            ) : (
              "—"
            ),
            stamp.batchId ? (
              <Link
                key={`${stamp.id}-batch`}
                href={stampBatchPath(stamp.batchId)}
                className="page-crumb-link font-mono"
              >
                {stamp.batchId.slice(0, 8)}
              </Link>
            ) : (
              "—"
            ),
            stamp.facilityId ? (
              facility ? (
                <Link
                  key={`${stamp.id}-facility`}
                  href={`/facilities/${stamp.facilityId}`}
                  className="ui-link"
                >
                  <BilingualName
                    en={facility.nameEn}
                    am={facility.nameAm}
                    locale={locale}
                  />
                </Link>
              ) : (
                <span key={`${stamp.id}-facility`} className="font-mono">
                  {stamp.facilityId.slice(0, 8)}
                </span>
              )
            ) : (
              "—"
            ),
            formatDate(stamp.createdAt, locale),
            <span
              key={`${stamp.id}-status`}
              className={locked ? "opacity-90" : undefined}
              title={locked ? t(locale, "inventory.pulledRowTitle") : undefined}
            >
              <StatusBadge status={stamp.status} locale={locale} />
            </span>,
          ];
        })}
        rowIds={rowIds}
        viewHref="/inventory/{id}"
        searchValues={
          serverList
            ? undefined
            : stamps.map((stamp) => stampGridSearchText(stamp, lookups))
        }
        sortValues={
          serverList
            ? undefined
            : stamps.map((stamp) => stampGridSortValues(stamp, lookups))
        }
        empty={empty ?? t(locale, "inventory.empty")}
        features={{
          ...(serverList ? SERVER_LIST_GRID_FEATURES : LIST_GRID_FEATURES),
          export: true,
          edit: false,
          print: true,
        }}
        selectedRowIds={selectedRowIds}
        onSelectionChange={onSelectionChange}
        bulkActions={bulkActions}
        resetFiltersNonce={resetFiltersNonce}
        exportFilename="egms-stamps"
        serverPagination={serverPagination}
        initialPageSize={initialPageSize}
      />
    </div>
  );
}
