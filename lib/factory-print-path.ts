import { normalizeStatus } from "@/lib/workflow";

/** Stamps on an open printer pull — docs/update 11/17-factory-print (2).md */
export function isPrintPoolLockedStampStatus(status?: string | null) {
  return normalizeStatus(status) === "PULLED";
}
