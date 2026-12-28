"use client";

import {
  DateField,
  EntityCheckboxList,
} from "@dechasaejara/react";
import { useMemo, useState } from "react";
import { Field } from "@/components/ui/Bilingual";
import { TextArea, TextField } from "@/components/ui/TextField";
import type { ActionState } from "@/lib/actions/state";
import { DropdownField } from "@/components/ui/Dropdown";

import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SwitchField } from "@/components/ui/SwitchField";
import type { Broadcast, BroadcastOptions, Organization, ScheduleWindow } from "@/lib/api/types";
import {
  BROADCAST_MIN_MINUTES,
  BROADCAST_OPEN_MAX_MINUTES,
  BROADCAST_RESTRICTED_MAX_MINUTES,
  asBroadcastChoice,
  audienceAllowsOrganizations,
  findLinkedWindow,
  windowLinkValue,
} from "@/features/broadcasts/broadcast";
import { addisLocalToIso, isoToAddisLocal } from "@/lib/datetime";
import { formatDateTime, localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

const MODE_LABEL: Record<string, string> = {
  NOTICE: "platform.modeNotice",
  DEGRADED: "platform.modeDegraded",
  READ_ONLY: "platform.modeReadOnly",
  MAINTENANCE: "platform.modeMaintenance",
};

const AUDIENCE_LABEL: Record<string, string> = {
  PUBLIC: "platform.audiencePublic",
  TAXPAYER_ORGS: "platform.audienceTaxpayer",
  TAX_AUTHORITY: "platform.audienceTax",
  ALL_USERS: "platform.audienceAll",
};

function addisBounds() {
  const now = isoToAddisLocal(new Date().toISOString());
  const later = isoToAddisLocal(new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString());
  return { min: now, max: later };
}

function previewEnd(startsAt: string, duration: string) {
  const minutes = Number(duration);
  const iso = addisLocalToIso(startsAt);
  if (!iso || !Number.isFinite(minutes) || minutes <= 0) return "";
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

function windowOptionLabel(locale: Locale, kind: string, row: ScheduleWindow) {
  const org = localizedLabel(
    locale,
    row.organization?.legalNameEn,
    row.organization?.legalNameAm,
    "",
  );
  const place = localizedLabel(
    locale,
    row.productionLine?.nameEn || row.productionLine?.name || row.facility?.nameEn,
    row.productionLine?.nameAm || row.facility?.nameAm,
    t(locale, "platform.wholeOrganization"),
  );
  return [
    kind,
    org,
    place,
    formatDateTime(row.startsAt, locale),
    row.durationMinutes ? `${row.durationMinutes} ${t(locale, "platform.minutes")}` : "",
    row.endsAt ? formatDateTime(row.endsAt, locale) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function BroadcastForm({
  locale,
  options,
  organizations,
  action,
  submitLabel,
  broadcast,
  allowPublish = false,
}: {
  locale: Locale;
  options: BroadcastOptions;
  organizations: Organization[];
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  broadcast?: Broadcast;
  allowPublish?: boolean;
}) {
  const modes = useMemo(
    () =>
      (options.modes ?? [])
        .map(asBroadcastChoice)
        .filter((item) => item.code && item.code !== "NORMAL"),
    [options.modes],
  );
  const audiences = useMemo(
    () => (options.audiences ?? []).map(asBroadcastChoice).filter((item) => item.code),
    [options.audiences],
  );
  const bounds = useMemo(() => addisBounds(), []);
  const [mode, setMode] = useState(broadcast?.mode || modes[0]?.code || "NOTICE");
  const [audience, setAudience] = useState(broadcast?.audience || audiences[0]?.code || "PUBLIC");
  const [link, setLink] = useState(broadcast ? windowLinkValue(broadcast) : "");
  const [copied, setCopied] = useState(false);
  const [startsAt, setStartsAt] = useState(
    broadcast ? isoToAddisLocal(broadcast.startsAt) : "",
  );
  const [duration, setDuration] = useState(
    broadcast?.durationMinutes ? String(broadcast.durationMinutes) : "",
  );

  const selected = modes.find((item) => item.code === mode);
  const requiresEnd = Boolean(selected?.requiresEnd);
  const maxMinutes = requiresEnd ? BROADCAST_RESTRICTED_MAX_MINUTES : BROADCAST_OPEN_MAX_MINUTES;
  const endIso = previewEnd(startsAt, duration);
  const showOrgs = audienceAllowsOrganizations(audience);

  const windowOptions = [
    { value: "", label: t(locale, "platform.noWindow") },
    ...(options.upcomingCipWindows ?? []).map((row) => ({
      value: `cip:${row.id}`,
      label: windowOptionLabel(locale, t(locale, "platform.cip"), row),
    })),
    ...(options.upcomingMaintenanceWindows ?? options.upcomingChangeoverWindows ?? []).map(
      (row) => ({
        value: `maintenance:${row.id}`,
        label: windowOptionLabel(locale, t(locale, "platform.maintenance"), row),
      }),
    ),
  ];

  function applyLink(value: string) {
    setLink(value);
    const row = findLinkedWindow(options, value);
    if (!row) {
      setCopied(false);
      return;
    }
    setStartsAt(isoToAddisLocal(row.startsAt));
    setDuration(row.durationMinutes ? String(row.durationMinutes) : "");
    setCopied(true);
  }

  return (
    <MutationForm
      action={action}
      locale={locale}
      className="page-form-grid"
      allowDuringFreeze
      successKey="platform.broadcastSaved"
    >
      <input type="hidden" name="requiresEnd" value={requiresEnd ? "true" : ""} />
      <input type="hidden" name="cipWindowId" value={link.startsWith("cip:") ? link.slice(4) : ""} />
      <input
        type="hidden"
        name="maintenanceWindowId"
        value={
          link.startsWith("maintenance:")
            ? link.slice(12)
            : link.startsWith("changeover:")
              ? link.slice(11)
              : ""
        }
      />
      <DropdownField
        label={t(locale, "platform.windowLink")}
        locale={locale}
        value={link}
        onValueChange={applyLink}
        clearable
        options={windowOptions}
      />
      {copied ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">{t(locale, "platform.windowCopied")}</p>
      ) : null}
      <TextField
        label={t(locale, "common.name")}
        name="title"
        required
        defaultValue={broadcast?.title}
      />
      <div className="page-form-grid-span-2">
        <TextArea
          label={t(locale, "platform.message")}
          name="message"
          required
          rows={4}
          defaultValue={broadcast?.message}
        />
      </div>
      <DropdownField
        label={t(locale, "platform.mode")}
        locale={locale}
        name="mode"
        required
        value={mode}
        onValueChange={setMode}
        options={modes.map((item) => ({
          value: item.code,
          label: MODE_LABEL[item.code]
            ? `${t(locale, MODE_LABEL[item.code])}${item.summary ? ` — ${item.summary}` : ""}`
            : item.summary
              ? `${item.code} — ${item.summary}`
              : item.code,
          searchText: item.summary,
        }))}
      />
      <DropdownField
        label={t(locale, "platform.audience")}
        locale={locale}
        name="audience"
        required
        value={audience}
        onValueChange={setAudience}
        options={audiences.map((item) => ({
          value: item.code,
          label: AUDIENCE_LABEL[item.code]
            ? t(locale, AUDIENCE_LABEL[item.code])
            : item.summary
              ? `${item.code} — ${item.summary}`
              : item.code,
          searchText: [item.code, item.summary].filter(Boolean).join(" "),
        }))}
      />
      {selected?.summary ? (
        <p className="page-form-grid-span-2 text-sm text-ink-soft">{selected.summary}</p>
      ) : null}
      <Field label={t(locale, "platform.startsAt")}>
        <DateField
          locale={locale}
          mode="datetime"
          name="startsAt"
          required
          min={bounds.min}
          max={bounds.max}
          value={startsAt}
          onValueChange={setStartsAt}
        />
        <p className="field-message">{t(locale, "platform.startHint")}</p>
      </Field>
      <TextField
        label={t(locale, "platform.durationMinutes")}
        name="durationMinutes"
        type="number"
        min={BROADCAST_MIN_MINUTES}
        max={maxMinutes}
        required={requiresEnd}
        value={duration}
        onChange={(event) => setDuration(event.target.value)}
        hint={
          endIso
            ? t(locale, "platform.endsAt", { time: formatDateTime(endIso, locale) })
            : t(locale, requiresEnd ? "platform.durationRequiredHint" : "platform.durationOptionalHint")
        }
      />
      {showOrgs ? (
        <div className="page-form-grid-span-2">
          <EntityCheckboxList
            locale={locale}
            name="organizationIds"
            label={t(locale, "platform.organizationIds")}
            emptyLabel={t(locale, "licenses.noLinkedOptions")}
            selected={broadcast?.organizationIds}
            options={organizations.map((org) => ({
              value: org.id,
              label: localizedLabel(locale, org.legalNameEn, org.legalNameAm, org.id.slice(0, 8)),
            }))}
          />
          <p className="mt-2 text-sm text-ink-soft">{t(locale, "platform.orgLimitHint")}</p>
        </div>
      ) : null}
      {allowPublish ? (
        <SwitchField
          name="publish"
          value="true"
          label={t(locale, "platform.publishNow")}
          description={t(locale, "platform.broadcastsBody")}
          className="page-form-grid-span-2"
        />
      ) : null}
      <SubmitButton locale={locale} className="page-form-grid-span-2 sm:w-fit">
        {submitLabel}
      </SubmitButton>
    </MutationForm>
  );
}
