import { dotCodeFromUid } from "@/lib/cap-designer/dot-code";

export function uiIdFromUid(uid: string) {
  const digits = uid.replace(/\D/g, "").slice(-10).padStart(10, "0");
  return `UIID-${digits}`;
}

/** Keep QR payload, dot-code pattern, and UI ID in sync. */
export function syncStampIdentity(stampUid: string) {
  const trimmed = stampUid.trim();
  return {
    stampUid: trimmed,
    dotCode: dotCodeFromUid(trimmed),
    uiId: uiIdFromUid(trimmed),
  };
}

export function stampQrPayload(stampUid: string) {
  const trimmed = stampUid.trim();
  return trimmed || "EGMS-SAMPLE";
}
