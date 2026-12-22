"use client";

import { useRef, useState } from "react";
import { CapDesignerField } from "@/features/designer/components/CapDesignerParts";
import { Button } from "@/components/ui/Button";
import { readLogoImageFile, readLogoImageFromClipboard } from "@/lib/cap-designer/logo-image";
import { t, type Locale } from "@/lib/i18n";

export function CapDesignerLogoImageField({
  locale,
  hasImage,
  onApply,
  onClear,
  onError,
}: {
  locale: Locale;
  hasImage: boolean;
  onApply: (dataUrl: string) => void;
  onClear: () => void;
  onError: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function ingest(file: File) {
    setBusy(true);
    try {
      onApply(await readLogoImageFile(file));
    } catch {
      onError();
    } finally {
      setBusy(false);
    }
  }

  return (
    <CapDesignerField label={t(locale, "designer.logoImageTitle")}>
      <p className="cap-designer-inspector-hint">{t(locale, "designer.logoImageHint")}</p>
      <div className="cap-designer-logo-image-actions">
        <Button
          variant="secondary"
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {t(locale, "designer.logoImageUpload")}
        </Button>
        {hasImage ? (
          <Button variant="ghost" type="button" disabled={busy} onClick={onClear}>
            {t(locale, "designer.logoImageClear")}
          </Button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void ingest(file);
        }}
      />
    </CapDesignerField>
  );
}

export async function applyLogoPasteFromClipboard(
  data: DataTransfer,
  onApply: (dataUrl: string) => void,
  onError: () => void,
) {
  try {
    const url = await readLogoImageFromClipboard(data);
    if (url) onApply(url);
  } catch {
    onError();
  }
}
