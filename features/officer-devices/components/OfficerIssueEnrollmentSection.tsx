"use client";

import { useActionState, useEffect, useState } from "react";
import type { ActionState } from "@/lib/actions/state";
import { Field } from "@/components/ui/Bilingual";
import { ActionFeedback } from "@/components/ui/ActionFeedback";
import { SubmitButton } from "@/components/ui/MutationForm";
import { OfficerEnrollmentPayloadPanel } from "@/features/officer-devices/components/OfficerEnrollmentPayloadPanel";
import {
  buildDefaultOfficerEnrollmentPayload,
  OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER,
} from "@/features/officer-devices/officer-enrollment-payload";
import { t, type Locale } from "@/lib/i18n";

function enrollmentStorageKey(deviceId: string) {
  return `egms-officer-enrollment:${deviceId}`;
}

export function OfficerIssueEnrollmentSection({
  locale,
  deviceId,
  assignmentId,
  officerId,
  issueAction,
}: {
  locale: Locale;
  deviceId: string;
  assignmentId?: string | null;
  officerId?: string | null;
  issueAction: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [jsonText, setJsonText] = useState(() =>
    buildDefaultOfficerEnrollmentPayload({ deviceId, assignmentId, officerId }),
  );

  useEffect(() => {
    const defaultJson = buildDefaultOfficerEnrollmentPayload({
      deviceId,
      assignmentId,
      officerId,
    });
    const saved = sessionStorage.getItem(enrollmentStorageKey(deviceId));
    if (saved && !saved.includes(OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER)) {
      setJsonText(saved);
      return;
    }
    setJsonText(defaultJson);
  }, [deviceId, assignmentId, officerId]);

  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    if (jsonText.includes(OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER)) {
      sessionStorage.removeItem(enrollmentStorageKey(deviceId));
      return;
    }
    sessionStorage.setItem(enrollmentStorageKey(deviceId), jsonText);
  }, [deviceId, jsonText]);

  return (
    <div className="stack-rows space-y-5">
      <IssueEnrollmentForm locale={locale} issueAction={issueAction} onIssuedJson={setJsonText} />
      <OfficerEnrollmentPayloadPanel
        locale={locale}
        deviceId={deviceId}
        assignmentId={assignmentId}
        officerId={officerId}
        jsonText={jsonText}
        onJsonChange={setJsonText}
        showIntro={false}
      />
    </div>
  );
}

function IssueEnrollmentForm({
  locale,
  issueAction,
  onIssuedJson,
}: {
  locale: Locale;
  issueAction: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  onIssuedJson: (json: string) => void;
}) {
  const [state, formAction, pending] = useActionState(issueAction, {});

  useEffect(() => {
    if (state.ok && state.reveal) onIssuedJson(state.reveal);
  }, [state.ok, state.reveal, onIssuedJson]);

  return (
    <form action={formAction} className="page-panel page-form-grid" aria-busy={pending}>
      <div className="page-form-grid-span-2">
        <h3 className="page-panel-title">{t(locale, "officerDevices.issueToken")}</h3>
        <p className="ui-section-desc">{t(locale, "officerDevices.tokenHint")}</p>
      </div>
      <fieldset disabled={pending} className="contents">
        <Field label={t(locale, "officerDevices.expiresInMinutes")}>
          <input
            className="field"
            name="expiresInMinutes"
            type="number"
            min={5}
            max={1440}
            placeholder="30"
          />
        </Field>
        <div className="flex items-end">
          <SubmitButton locale={locale} layout="full">
            {t(locale, "officerDevices.issueToken")}
          </SubmitButton>
        </div>
      </fieldset>
      <div className="page-form-grid-span-2">
        <ActionFeedback locale={locale} pending={pending} state={state} />
      </div>
    </form>
  );
}
