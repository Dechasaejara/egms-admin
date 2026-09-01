"use client";

import { useState } from "react";
import { transitionStampsAction, createStampReturnAction } from "@/lib/actions/stamps";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StampReturnFields } from "@/components/forms/StampReturnFields";
import { Field } from "@/components/ui/Bilingual";
import type { DataGridCreate } from "@/components/ui/DataGrid";
import { DataGrid } from "@/components/ui/DataGrid";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";
import type { Facility, Stamp } from "@/lib/api/types";
import {
  canRequestReturn,
  legalStampTransitions,
  type StampTransitionKind,
} from "@/lib/workflow";

const LABELS: Record<StampTransitionKind, string> = {
  allocate: "inventory.allocate",
  deliver: "inventory.deliver",
  affix: "inventory.affix",
  activate: "inventory.activate",
  "in-market": "inventory.inMarket",
  destroy: "inventory.destroy",
  revoke: "inventory.revoke",
};

export function StampOpsPanel({
  locale,
  stamps,
  facilities,
  allowedKinds,
  showReturn,
  canManage,
  create,
}: {
  locale: Locale;
  stamps: Stamp[];
  facilities: Facility[];
  allowedKinds?: StampTransitionKind[];
  showReturn?: boolean;
  canManage: boolean;
  create?: DataGridCreate;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const selectedStamps = stamps.filter((stamp) => selected.includes(stamp.id));
  const statuses = [...new Set(selectedStamps.map((stamp) => stamp.status ?? ""))];
  const mixed = statuses.length > 1;
  const status = statuses[0];
  const legal = legalStampTransitions(status).filter((kind) =>
    allowedKinds ? allowedKinds.includes(kind) : true,
  );
  const forward = legal.filter((kind) => kind !== "destroy" && kind !== "revoke");
  const control = legal.filter((kind) => kind === "destroy" || kind === "revoke");

  return (
    <div className="space-y-6">
      <DataGrid
        locale={locale}
        create={create}
        columns={[
          { id: "uid", label: t(locale, "common.uid") },
          { id: "status", label: t(locale, "common.status") },
        ]}
        rows={stamps.map((stamp) => [
          <span key={stamp.id} className="font-mono">
            {stamp.uid ?? stamp.id.slice(0, 8)}
          </span>,
          <StatusBadge
            key={`${stamp.id}-status`}
            status={stamp.status}
            locale={locale}
          />,
        ])}
        rowIds={stamps.map((stamp) => stamp.id)}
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
        selectedRowIds={selected}
        onSelectionChange={setSelected}
        exportFilename="egms-stamps"
      />
      {canManage ? (
        <div className="card space-y-4 p-5">
          <p className="font-semibold">
            {t(locale, "common.selected")} {selected.length}
          </p>
          {mixed ? (
            <p className="text-sm text-bad">{t(locale, "inventory.mixedSelection")}</p>
          ) : null}
          {!selected.length ? (
            <p className="text-sm text-ink-soft">{t(locale, "inventory.noSelection")}</p>
          ) : null}
          {!mixed && selected.length ? (
            <>
              <div className="flex flex-wrap gap-3">
                {forward.map((kind) => (
                  <MutationForm key={kind} locale={locale} action={transitionStampsAction.bind(null, kind)}>
                    {selected.map((id) => (
                      <input key={id} type="hidden" name="stampId" value={id} />
                    ))}
                    <SubmitButton locale={locale}>{t(locale, LABELS[kind])}</SubmitButton>
                  </MutationForm>
                ))}
              </div>
              {control.length ? (
                <div className="space-y-3 border-t border-hairline pt-4">
                  <p className="text-sm font-semibold">{t(locale, "common.controlActions")}</p>
                  {control.map((kind) => (
                    <MutationForm
                      key={kind}
                      locale={locale}
                      action={transitionStampsAction.bind(null, kind)}
                      className="grid max-w-md gap-2"
                    >
                      {selected.map((id) => (
                        <input key={id} type="hidden" name="stampId" value={id} />
                      ))}
                      <Field label={t(locale, "common.reason")}>
                        <input className="field" name="reason" required />
                      </Field>
                      <SubmitButton locale={locale} variant="danger" className="w-full sm:w-fit">
                        {t(locale, LABELS[kind])}
                      </SubmitButton>
                    </MutationForm>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
      {showReturn && selectedStamps.length === 1 && canRequestReturn(status) ? (
        <MutationForm action={createStampReturnAction} locale={locale} className="card max-w-xl space-y-3 p-5">
          <h2 className="font-semibold">{t(locale, "inventory.returnTitle")}</h2>
          <StampReturnFields
            locale={locale}
            stampId={selectedStamps[0].id}
            organizationId={selectedStamps[0].organizationId}
            facilities={facilities}
          />
          <SubmitButton locale={locale} variant="ghost" className="w-full sm:w-fit">
            {t(locale, "common.create")}
          </SubmitButton>
        </MutationForm>
      ) : null}
    </div>
  );
}
