"use client";

import QRCode from "qrcode";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  buildDefaultOfficerEnrollmentPayload,
  OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER,
  parseOfficerEnrollmentPayload,
} from "@/features/officer-devices/officer-enrollment-payload";
import { t, type Locale } from "@/lib/i18n";

export function OfficerEnrollmentPayloadPanel({
  locale,
  deviceId,
  assignmentId,
  officerId,
  jsonText: controlledJson,
  onJsonChange,
  showIntro = true,
}: {
  locale: Locale;
  deviceId: string;
  assignmentId?: string | null;
  officerId?: string | null;
  jsonText?: string;
  onJsonChange?: (value: string) => void;
  showIntro?: boolean;
}) {
  const textareaId = useId();
  const [internalJson, setInternalJson] = useState(() =>
    buildDefaultOfficerEnrollmentPayload({ deviceId, assignmentId, officerId }),
  );
  const jsonText = controlledJson ?? internalJson;
  const setJsonText = onJsonChange ?? setInternalJson;

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [qrGenerating, setQrGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const parsed = parseOfficerEnrollmentPayload(jsonText);

  useEffect(() => {
    if (controlledJson !== undefined) return;
    setInternalJson(
      buildDefaultOfficerEnrollmentPayload({
        deviceId,
        assignmentId,
        officerId,
      }),
    );
  }, [controlledJson, deviceId, assignmentId, officerId]);

  async function generateQr() {
    if (!parsed || !parsed.enrollmentToken.trim()) {
      setQrDataUrl(null);
      setQrError(false);
      return;
    }
    setQrGenerating(true);
    setQrError(false);
    try {
      const url = await QRCode.toDataURL(jsonText, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 280,
      });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl(null);
      setQrError(true);
    } finally {
      setQrGenerating(false);
    }
  }

  useEffect(() => {
    if (!parsed) return;
    if (parsed.enrollmentToken === OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER) return;
    void generateQr();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- regenerate when issued token updates JSON
  }, [jsonText]);

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="officer-enrollment-handoff">
      <div className="officer-enrollment-handoff__editor page-panel">
        {showIntro ? (
          <p className="ui-section-desc">{t(locale, "officerDevices.enrollmentPayloadBody")}</p>
        ) : null}
        <label className="grid gap-1" htmlFor={textareaId}>
          <span className="label">{t(locale, "officerDevices.enrollmentPayloadJson")}</span>
          <textarea
            id={textareaId}
            className="field officer-enrollment-handoff__json font-mono text-xs"
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            spellCheck={false}
          />
        </label>
        {!parsed ? (
          <p className="text-sm text-ink-soft" role="alert">
            {t(locale, "officerDevices.enrollmentPayloadInvalid")}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => void copyJson()}>
            {copied ? t(locale, "grid.copied") : t(locale, "grid.copy")}
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={qrGenerating}
            loadingLabel={t(locale, "common.working")}
            onClick={() => void generateQr()}
            disabled={!parsed}
          >
            {t(locale, "officerDevices.generateQr")}
          </Button>
        </div>
      </div>

      <div className="officer-enrollment-handoff__qr page-panel">
        <h3 className="page-panel-title">{t(locale, "officerDevices.enrollmentQrTitle")}</h3>
        <p className="ui-section-desc">{t(locale, "officerDevices.enrollmentQrHint")}</p>
        <div className="officer-enrollment-handoff__qr-frame">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={t(locale, "officerDevices.enrollmentQrAlt")}
              className="officer-enrollment-handoff__qr-image"
              width={280}
              height={280}
            />
          ) : (
            <div className="officer-enrollment-handoff__qr-placeholder">
              {qrError
                ? t(locale, "officerDevices.enrollmentQrFailed")
                : t(locale, "officerDevices.enrollmentQrPending")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
