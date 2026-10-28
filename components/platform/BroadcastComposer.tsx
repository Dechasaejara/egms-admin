"use client";

import { useMemo, useState } from "react";
import { createBroadcastAction } from "@/lib/actions/platform";
import { Field } from "@/components/ui/Bilingual";
import { DateField } from "@/components/ui/DateField";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { isoToAddisLocal } from "@/lib/datetime";
import { t, type Locale } from "@/lib/i18n";
import type { BroadcastOptions, Organization, ScheduleWindow } from "@/lib/api/types";

type Choice = { code: string; summary?: string; requiresEnd?: boolean };

function asChoice(value: string | { mode?: string; code?: string; value?: string; audience?: string; summary?: string; description?: string; requiresEnd?: boolean }): Choice {
  if (typeof value === "string") return { code: value };
  return {
    code: value.code || value.mode || value.value || value.audience || "",
    summary: value.summary || value.description,
    requiresEnd: value.requiresEnd,
  };
}

function windowText(row: ScheduleWindow) {
  const place =
    row.productionLine?.nameEn ||
    row.productionLine?.name ||
    row.facility?.nameEn ||
    row.organization?.legalNameEn ||
    row.organizationId ||
    row.id.slice(0, 8);
  return `${place} · ${row.durationMinutes ?? "—"}m`;
}

export function BroadcastComposer({
  locale,
  options,
  organizations,
}: {
  locale: Locale;
  options: BroadcastOptions;
  organizations: Organization[];
}) {
  const modes = useMemo(
    () => (options.modes ?? []).map(asChoice).filter((item) => item.code && item.code !== "NORMAL"),
    [options.modes],
  );
  const audiences = useMemo(
    () => (options.audiences ?? []).map(asChoice).filter((item) => item.code),
    [options.audiences],
  );
  const [mode, setMode] = useState(modes[0]?.code ?? "NOTICE");
  const [link, setLink] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [duration, setDuration] = useState("");

  const selected = modes.find((item) => item.code === mode);

  function applyLink(value: string) {
    setLink(value);
    const row = value.startsWith("cip:")
      ? options.upcomingCipWindows?.find((item) => item.id === value.slice(4))
      : value.startsWith("changeover:")
        ? options.upcomingChangeoverWindows?.find((item) => item.id === value.slice(11))
        : undefined;
    if (!row) return;
    setStartsAt(isoToAddisLocal(row.startsAt));
    setDuration(row.durationMinutes ? String(row.durationMinutes) : "");
  }

  return (
    <MutationForm
      action={createBroadcastAction}
      locale={locale}
      className="card grid gap-3 p-5"
      allowDuringFreeze
      successKey="platform.broadcastSaved"
    >
      <input type="hidden" name="cipWindowId" value={link.startsWith("cip:") ? link.slice(4) : ""} />
      <input
        type="hidden"
        name="changeoverWindowId"
        value={link.startsWith("changeover:") ? link.slice(11) : ""}
      />
      <Field label={t(locale, "platform.windowLink")}>
        <select className="field" value={link} onChange={(event) => applyLink(event.target.value)}>
          <option value="">{t(locale, "platform.noWindow")}</option>
          {(options.upcomingCipWindows ?? []).map((row) => (
            <option key={`cip-${row.id}`} value={`cip:${row.id}`}>
              {t(locale, "platform.cip")} · {windowText(row)}
            </option>
          ))}
          {(options.upcomingChangeoverWindows ?? []).map((row) => (
            <option key={`co-${row.id}`} value={`changeover:${row.id}`}>
              {t(locale, "platform.changeover")} · {windowText(row)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="title" required />
      </Field>
      <Field label={t(locale, "platform.message")}>
        <textarea className="field" name="message" required rows={4} />
      </Field>
      <Field label={t(locale, "platform.mode")}>
        <select className="field" name="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
          {modes.map((item) => (
            <option key={item.code} value={item.code}>
              {item.summary ? `${item.code} — ${item.summary}` : item.code}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "platform.audience")}>
        <select className="field" name="audience" defaultValue={audiences[0]?.code ?? "PUBLIC"}>
          {audiences.map((item) => (
            <option key={item.code} value={item.code}>
              {item.summary ? `${item.code} — ${item.summary}` : item.code}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, "platform.startsAt")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="startsAt"
          required
          value={startsAt}
          onValueChange={setStartsAt}
        />
      </Field>
      <Field label={t(locale, "platform.durationMinutes")}>
        <input
          className="field"
          name="durationMinutes"
          type="number"
          min={15}
          max={selected?.requiresEnd ? 4320 : 43200}
          required={Boolean(selected?.requiresEnd)}
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
        />
      </Field>
      <Field label={t(locale, "platform.organizationIds")}>
        <select className="field" name="organizationIds" multiple size={4}>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.legalNameEn}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="publish" value="true" />
        {t(locale, "platform.publishNow")}
      </label>
      <SubmitButton locale={locale}>{t(locale, "platform.saveBroadcast")}</SubmitButton>
    </MutationForm>
  );
}
