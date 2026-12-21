"use client";

import { useState } from "react";
import type { ScheduleRecurrence } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { Field } from "@/components/ui/Bilingual";
import { t, type Locale } from "@/lib/i18n";

const RECURRENCE_OPTIONS: ScheduleRecurrence[] = ["ONCE", "DAILY", "WEEKLY", "EVERY_N_DAYS"];

const RECURRENCE_LABEL: Record<ScheduleRecurrence, "platform.recurrenceONCE" | "platform.recurrenceDAILY" | "platform.recurrenceWEEKLY" | "platform.recurrenceEVERY_N_DAYS"> = {
  ONCE: "platform.recurrenceONCE",
  DAILY: "platform.recurrenceDAILY",
  WEEKLY: "platform.recurrenceWEEKLY",
  EVERY_N_DAYS: "platform.recurrenceEVERY_N_DAYS",
};

export function ScheduleRecurrenceFields({
  locale,
  defaultRecurrence = "ONCE",
  defaultIntervalDays,
}: {
  locale: Locale;
  defaultRecurrence?: ScheduleRecurrence | string;
  defaultIntervalDays?: number | null;
}) {
  const initial = RECURRENCE_OPTIONS.includes(defaultRecurrence as ScheduleRecurrence)
    ? (defaultRecurrence as ScheduleRecurrence)
    : "ONCE";
  const [recurrence, setRecurrence] = useState<ScheduleRecurrence>(initial);

  return (
    <>
      <DropdownField
        locale={locale}
        label={t(locale, "platform.recurrence")}
        name="recurrence"
        required
        value={recurrence}
        onValueChange={(value) => setRecurrence(value as ScheduleRecurrence)}
        options={RECURRENCE_OPTIONS.map((code) => ({
          value: code,
          label: t(locale, RECURRENCE_LABEL[code]),
        }))}
      />
      {recurrence === "EVERY_N_DAYS" ? (
        <Field label={t(locale, "platform.intervalDays")}>
          <input
            className="field"
            type="number"
            name="intervalDays"
            min={1}
            max={366}
            required
            defaultValue={defaultIntervalDays ?? 1}
          />
        </Field>
      ) : null}
    </>
  );
}
