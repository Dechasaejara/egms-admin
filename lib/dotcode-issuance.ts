import type { DotcodeStatus } from "@/lib/api/types";

export function dotcodeIssuanceMode(status: DotcodeStatus): string {
  return (status.issuance ?? status.mode ?? "").trim().toLowerCase();
}

/** Gateway allows POST /admin/uid-batches/generate (mark signing). */
export function isDotcodeIssuanceEnabled(status: DotcodeStatus): boolean {
  const mode = dotcodeIssuanceMode(status);
  if (!mode || mode === "off" || mode === "disabled" || mode === "none") {
    return false;
  }
  if (mode === "lab") {
    return status.labAllowed !== false;
  }
  if (mode === "hsm") {
    return status.hsmReady === true;
  }
  return true;
}
