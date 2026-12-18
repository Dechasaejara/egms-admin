"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  attachLicenseApplicationDocumentsAction,
} from "@/lib/actions/licenses";
import {
  completeStorageUploadAction,
  initStorageUploadAction,
} from "@/lib/actions/storage";
import type { StorageObject } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";

const LICENSE_DOCUMENT_TYPES = [
  "TRADE_LICENSE",
  "TIN_CERTIFICATE",
  "FACILITY_PERMIT",
  "PRODUCT_REGISTRATION",
  "OTHER",
] as const;

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export function LicenseApplicationDocumentsPanel({
  locale,
  applicationId,
  organizationId,
  canAttach,
  objects,
}: {
  locale: Locale;
  applicationId: string;
  organizationId: string;
  canAttach: boolean;
  objects: StorageObject[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [documentType, setDocumentType] = useState("TRADE_LICENSE");
  const [busy, startTransition] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);

  function onPickFile() {
    inputRef.current?.click();
  }

  function onFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !canAttach) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setUploadError(t(locale, "storage.unsupportedType"));
      return;
    }

    setUploadError(null);
    startTransition(async () => {
      const initForm = new FormData();
      initForm.set("organizationId", organizationId);
      initForm.set("resourceType", "LICENSE_APPLICATION");
      initForm.set("resourceId", applicationId);
      initForm.set("fileName", file.name);
      initForm.set("contentType", file.type);
      initForm.set("contentLength", String(file.size));

      const initState = await initStorageUploadAction({ ok: false }, initForm);
      if (!initState.ok || !initState.init) {
        setUploadError(initState.error ?? t(locale, "storage.uploadFailed"));
        return;
      }

      const { upload, objectId } = initState.init;
      const put = await fetch(upload.url, {
        method: upload.method,
        headers: upload.headers,
        body: file,
      });
      if (!put.ok) {
        setUploadError(t(locale, "storage.uploadFailed"));
        return;
      }

      const completeForm = new FormData();
      completeForm.set("objectId", objectId);
      const completeState = await completeStorageUploadAction({ ok: false }, completeForm);
      if (!completeState.ok) {
        setUploadError(completeState.error ?? t(locale, "storage.uploadFailed"));
        return;
      }

      const attachForm = new FormData();
      attachForm.set("objectId", objectId);
      attachForm.set("documentType", documentType);
      const attachState = await attachLicenseApplicationDocumentsAction(
        applicationId,
        { ok: false },
        attachForm,
      );
      if (!attachState.ok) {
        setUploadError(attachState.error ?? t(locale, "storage.linkFailed"));
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="stack-rows">
      {objects.length ? (
        <ul className="record-list">
          {objects.map((item) => {
            const id = item.objectId ?? item.id;
            return (
              <li key={id} className="record-row">
                <div className="record-row-main">
                  <p className="record-row-title">{item.fileName ?? id.slice(0, 8)}</p>
                  {item.contentType ? (
                    <p className="record-row-subtitle">{item.contentType}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="ui-section-desc">{t(locale, "licenses.documentsEmpty")}</p>
      )}

      {canAttach ? (
        <div className="flex flex-col gap-3 pt-2">
          <p className="ui-section-desc">{t(locale, "licenses.documentsHint")}</p>
          <DropdownField
            label={t(locale, "licenses.documentType")}
            locale={locale}
            value={documentType}
            onValueChange={setDocumentType}
            options={LICENSE_DOCUMENT_TYPES.map((value) => ({
              value,
              label: t(locale, `licenses.documentTypes.${value}`),
            }))}
          />
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept={Array.from(ALLOWED_TYPES).join(",")}
            onChange={onFileSelected}
          />
          <button
            type="button"
            className="btn btn-secondary w-full sm:w-fit"
            disabled={busy}
            onClick={onPickFile}
          >
            {busy ? t(locale, "common.working") : t(locale, "storage.uploadFile")}
          </button>
          {uploadError ? <p className="text-sm text-bad">{uploadError}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
