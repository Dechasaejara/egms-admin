"use client";

import { useMemo, useState } from "react";
import { createStampReturnAction } from "@/lib/actions/stamps";
import { StampTransitionBulkForm } from "@/components/stamps/StampTransitionForm";
import { StampReturnFields } from "@/components/forms/StampReturnFields";
import type { DataGridCreate, DataGridServerPagination } from "@/components/ui/DataGrid";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useGridSelection } from "@/components/ui/useGridSelection";
import { t, type Locale } from "@/lib/i18n";
import type { Facility, Stamp } from "@/lib/api/types";
import {
  canRequestReturn,
  legalStampTransitions,
  type StampTransitionKind,
} from "@/lib/workflow";

export function StampOpsPanel({
  locale,
  stamps,
  facilities,
  allowedKinds,
  showReturn,
  canManage,
  serverPagination,
  initialPageSize,
  create,
}: {
  locale: Locale;
  stamps: Stamp[];
  facilities: Facility[];
  allowedKinds?: StampTransitionKind[];
  showReturn?: boolean;
  canManage: boolean;
  create?: DataGridCreate;
  serverPagination?: DataGridServerPagination;
  initialPageSize?: number;
}) {
  const rowIds = useMemo(() => stamps.map((stamp) => stamp.id), [stamps]);
  const {
    selectedRowIds,
    onSelectionChange,
    afterMutation,
    clearSelection,
  } = useGridSelection(rowIds);
  const [resetFiltersNonce, setResetFiltersNonce] = useState(0);

  const selectedStamps = stamps.filter((stamp) => selectedRowIds.includes(stamp.id));
  const statuses = [...new Set(selectedStamps.map((stamp) => stamp.status ?? ""))];
  const mixed = statuses.length > 1;
  const status = statuses[0];
  const legal = legalStampTransitions(status).filter((kind) =>
    allowedKinds ? allowedKinds.includes(kind) : true,
  );
  const forward = legal.filter((kind) => kind !== "destroy" && kind !== "revoke");
  const control = legal.filter((kind) => kind === "destroy" || kind === "revoke");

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
            className="grid gap-4"
            onSuccess={afterMutation}
          >
            <StampReturnFields
              locale={locale}
              stampIds={selectedRowIds}
              organizationId={returnOrganizationId}
              facilities={facilities}
            />
            <SubmitButton locale={locale} variant="ghost" className="w-full sm:w-fit">
              {t(locale, "common.create")}
            </SubmitButton>
          </MutationForm>
        ),
      }
    : undefined;

  const gridCreate = create ?? returnCreate;

  const bulkActions =
    canManage && selectedRowIds.length && !mixed ? (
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
    ) : null;

  return (
    <div className="space-y-6">
      <DataGrid
        locale={locale}
        create={gridCreate}
        columns={[
          { id: "uid", label: t(locale, "common.uid") },
          { id: "status", label: t(locale, "common.status"), filterable: true },
        ]}
        rows={stamps.map((stamp) => [
          <span key={stamp.id} className="font-mono">
            {stamp.uid?.trim() ? stamp.uid : t(locale, "stamps.uidHidden")}
          </span>,
          <StatusBadge
            key={`${stamp.id}-status`}
            status={stamp.status}
            locale={locale}
          />,
        ])}
        rowIds={rowIds}
        viewHref="/inventory/{id}"
        searchValues={stamps.map((stamp) =>
          [stamp.uid, stamp.id, stamp.status].filter(Boolean).join(" "),
        )}
        sortValues={stamps.map((stamp) => ({
          uid: stamp.uid ?? stamp.id,
          status: stamp.status,
        }))}
        empty={t(locale, "inventory.empty")}
        features={{
          filters: true,
          selection: true,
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
      {canManage && selectedRowIds.length ? (
        <div className="card space-y-3 p-5 text-sm">
          <p className="font-semibold">
            {t(locale, "inventory.staged", { count: selectedRowIds.length })}
          </p>
          {mixed ? (
            <p className="text-bad">{t(locale, "inventory.mixedSelection")}</p>
          ) : (
            <p className="text-ink-soft">{t(locale, "inventory.stagedHint")}</p>
          )}
          <button type="button" className="btn btn-ghost" onClick={clearSelection}>
            {t(locale, "grid.clearSelection")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
