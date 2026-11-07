export const OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER = "paste-the-one-time-token-from-HQ-here";

export type OfficerEnrollmentPayload = {
  deviceId: string;
  assignmentId: string;
  officerId: string;
  enrollmentToken: string;
};

export function formatOfficerEnrollmentPayload(payload: OfficerEnrollmentPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function buildDefaultOfficerEnrollmentPayload(ids: {
  deviceId: string;
  assignmentId?: string | null;
  officerId?: string | null;
}): string {
  return formatOfficerEnrollmentPayload({
    deviceId: ids.deviceId,
    assignmentId: ids.assignmentId ?? "",
    officerId: ids.officerId ?? "",
    enrollmentToken: OFFICER_ENROLLMENT_TOKEN_PLACEHOLDER,
  });
}

export function parseOfficerEnrollmentPayload(text: string): OfficerEnrollmentPayload | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (typeof parsed.deviceId !== "string") return null;
    if (typeof parsed.assignmentId !== "string") return null;
    if (typeof parsed.officerId !== "string") return null;
    if (typeof parsed.enrollmentToken !== "string") return null;
    return {
      deviceId: parsed.deviceId,
      assignmentId: parsed.assignmentId,
      officerId: parsed.officerId,
      enrollmentToken: parsed.enrollmentToken,
    };
  } catch {
    return null;
  }
}

export function officerEnrollmentPayloadFromTokenResponse(payload: {
  enrollmentToken: string;
  deviceId: string;
  assignmentId: string;
  officerId: string;
}): string {
  return formatOfficerEnrollmentPayload({
    deviceId: payload.deviceId,
    assignmentId: payload.assignmentId,
    officerId: payload.officerId,
    enrollmentToken: payload.enrollmentToken,
  });
}
