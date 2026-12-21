"use client";

import { useEffect, useState } from "react";
import { loadActiveProductionLines } from "@/lib/actions/production-lines";
import type { ActionState } from "@/lib/actions/state";
import type { Facility, ProductionLine } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { DropdownField } from "@/components/ui/Dropdown";
import { ScheduleRecurrenceFields } from "@/features/schedules/forms/ScheduleRecurrenceFields";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function ScheduleWindowForm({
  locale,
  organizationId,
  facilities,
  action,
  submitLabel,
}: {
  locale: Locale;
  organizationId: string;
  facilities: Facility[];
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
}) {
  const [facilityId, setFacilityId] = useState("");
  const [lines, setLines] = useState<ProductionLine[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadActiveProductionLines(facilityId).then((rows) => {
      if (!cancelled) setLines(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [facilityId]);

  return (
    <MutationForm
      action={action}
      locale={locale}
      className="grid gap-4"
      blockDuringFreeze
      successKey="platform.windowFiled"
    >
      <input type="hidden" name="organizationId" value={organizationId} />
      <DropdownField
        locale={locale}
        label={t(locale, "common.facility")}
        name="facilityId"
        value={facilityId}
        onValueChange={setFacilityId}
        placeholder={t(locale, "platform.wholeOrganization")}
        options={facilities.map((facility) => ({
          value: facility.id,
          label: localizedLabel(locale, facility.nameEn, facility.nameAm),
        }))}
      />
      <DropdownField
        key={facilityId || "line"}
        locale={locale}
        label={t(locale, "platform.productionLine")}
        name="productionLineId"
        disabled={!facilityId}
        placeholder={t(locale, "platform.anyLine")}
        options={lines.map((line) => ({
          value: line.id,
          label: line.name || line.lineCode,
        }))}
      />
      <Field label={t(locale, "platform.startsAt")}>
        <DateField locale={locale} mode="datetime" name="startsAt" required />
      </Field>
      <Field label={t(locale, "platform.durationMinutes")}>
        <input className="field" type="number" name="durationMinutes" min={15} max={4320} required />
      </Field>
      <ScheduleRecurrenceFields locale={locale} />
      <Field label={t(locale, "common.notes")}>
        <textarea className="field" name="notes" rows={3} />
      </Field>
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {submitLabel}
      </SubmitButton>
    </MutationForm>
  );
}
