import { normalizeStatus } from "@/features/workflows/workflow";

/** Stamps on an open printer pull — docs/wave 2/17-factory-print (2).md */
export function isPrintPoolLockedStampStatus(status?: string | null) {
  return normalizeStatus(status) === "PULLED";
}
