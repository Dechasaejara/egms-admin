import type { OfficerDeviceDetail } from "@/features/officer-devices/api";

type AssignmentLike = { id?: string; officerId?: string; status?: string } | null | undefined;

function readAssignment(raw: OfficerDeviceDetail & Record<string, unknown>): AssignmentLike {
  const direct = raw.assignment ?? raw.openAssignment ?? raw.currentAssignment;
  if (direct && typeof direct === "object") return direct as AssignmentLike;
  if (typeof raw.assignmentId === "string" && raw.assignmentId) {
    return { id: raw.assignmentId };
  }
  const list = raw.assignments;
  if (Array.isArray(list)) {
    const open = list.find(
      (item) =>
        item &&
        typeof item === "object" &&
        String((item as { status?: string }).status ?? "").toUpperCase() !== "CLOSED",
    ) as AssignmentLike;
    if (open) return open;
    const first = list[0];
    if (first && typeof first === "object") return first as AssignmentLike;
  }
  return null;
}

export function resolveOfficerDeviceEnrollmentContext(
  row: OfficerDeviceDetail,
  routeDeviceId: string,
) {
  const raw = row as OfficerDeviceDetail & Record<string, unknown>;
  const assignment = readAssignment(raw);
  const assignmentId = assignment?.id;
  const assignmentOfficer =
    assignment && typeof (assignment as { officer?: { id?: string } }).officer === "object"
      ? (assignment as { officer?: { id?: string } }).officer?.id
      : undefined;
  const officerId =
    row.officerId ??
    assignment?.officerId ??
    assignmentOfficer ??
    (typeof raw.officer_id === "string" ? raw.officer_id : undefined) ??
    row.officer?.id;
  const deviceId = row.id || routeDeviceId;
  const trustStatus = String(row.trustStatus ?? raw.trust_status ?? "").toUpperCase();

  return {
    deviceId,
    assignmentId,
    officerId,
    trustStatus,
    hasEnrollmentIds: Boolean(assignmentId && officerId),
  };
}
