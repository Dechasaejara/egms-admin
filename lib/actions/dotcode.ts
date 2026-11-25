"use server";

import { isMissingStampMark } from "@/lib/api/dotcode";
import { ApiError } from "@/lib/api/client";
import { isActionState, resolveActionUser } from "@/lib/actions/action-auth";
import { getStamp } from "@/lib/api/stamps";
import { loadStampMarkForDotCode } from "@/lib/dotcode-load";
import { syncStampIdentity } from "@/lib/cap-designer/stamp-identity";
import { canReadStamps } from "@/lib/auth/permissions";
import { withAccessToken } from "@/lib/dal";

export type DesignerStampMarkResult =
  | {
      ok: true;
      dotBitsBase64: string;
      pitchMm: number;
      uid?: string;
      qrPayload?: string | null;
      profile?: string;
    }
  | {
      ok: false;
      reason: "forbidden" | "not_found" | "no_bits" | "gateway";
      message: string;
    };

/** Load signed dot grid for the stamp record selected in the designer (by inventory id). */
export async function loadDesignerStampMarkForRecordAction(
  stampRecordId: string,
): Promise<DesignerStampMarkResult & { identity?: ReturnType<typeof syncStampIdentity> }> {
  const user = await resolveActionUser();
  if (isActionState(user)) {
    return { ok: false, reason: "forbidden", message: "Session expired." };
  }
  if (!canReadStamps(user)) {
    return { ok: false, reason: "forbidden", message: "Not allowed to load stamp marks." };
  }

  const recordId = stampRecordId.trim();
  if (!recordId) {
    return { ok: false, reason: "no_bits", message: "Select a sample stamp first." };
  }

  try {
    return await withAccessToken(async (token) => {
      const stamp = await getStamp(token, recordId);
      const uid = stamp.uid?.trim() ?? "";
      if (!uid) {
        return {
          ok: false,
          reason: "no_bits",
          message: "This stamp has no UID yet. Pick an issued stamp.",
        };
      }
      const mark = await loadStampMarkForDotCode(token, uid);
      const bits = mark.dotBitsBase64?.trim() ?? "";
      if (!bits) {
        return {
          ok: false,
          reason: "no_bits",
          message: "Mark exists but dot grid bits are not ready yet.",
        };
      }
      const qrPayload = mark.qrPayload?.trim() || "";
      return {
        ok: true,
        dotBitsBase64: bits,
        pitchMm: mark.pitchMm && mark.pitchMm > 0 ? mark.pitchMm : 0.25,
        uid,
        qrPayload: qrPayload || null,
        profile: mark.profile,
        // Match sample-stamp dropdown: inventory UID, not mark qrPayload.
        identity: syncStampIdentity(uid),
      };
    });
  } catch (error) {
    if (isMissingStampMark(error)) {
      return { ok: false, reason: "not_found", message: "No signed mark for this stamp yet." };
    }
    if (error instanceof ApiError) {
      return {
        ok: false,
        reason: "gateway",
        message: error.message || "Gateway error loading mark.",
      };
    }
    return { ok: false, reason: "gateway", message: "Could not load stamp mark." };
  }
}

export async function loadDesignerStampMarkAction(
  stampInput: string,
): Promise<DesignerStampMarkResult> {
  const user = await resolveActionUser();
  if (isActionState(user)) {
    return { ok: false, reason: "forbidden", message: "Session expired." };
  }
  if (!canReadStamps(user)) {
    return { ok: false, reason: "forbidden", message: "Not allowed to load stamp marks." };
  }

  const stamp = stampInput.trim();
  if (!stamp) {
    return { ok: false, reason: "no_bits", message: "Enter a stamp UID first." };
  }

  try {
    const mark = await withAccessToken((token) => loadStampMarkForDotCode(token, stamp));
    const bits = mark.dotBitsBase64?.trim() ?? "";
    if (!bits) {
      return {
        ok: false,
        reason: "no_bits",
        message: "Mark exists but dot grid bits are not ready yet.",
      };
    }
    return {
      ok: true,
      dotBitsBase64: bits,
      pitchMm: mark.pitchMm && mark.pitchMm > 0 ? mark.pitchMm : 0.25,
      uid: mark.uid ?? undefined,
      qrPayload: mark.qrPayload,
      profile: mark.profile,
    };
  } catch (error) {
    if (isMissingStampMark(error)) {
      return { ok: false, reason: "not_found", message: "No signed mark for this stamp yet." };
    }
    if (error instanceof ApiError) {
      return {
        ok: false,
        reason: "gateway",
        message: error.message || "Gateway error loading mark.",
      };
    }
    return { ok: false, reason: "gateway", message: "Could not load stamp mark." };
  }
}