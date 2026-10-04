import "server-only";

import { apiRequest } from "@/lib/api/client";
import type { VerificationAnalytics } from "@/lib/api/types";

export function getVerificationAnalytics(token: string, days = 7) {
  return apiRequest<VerificationAnalytics>("/admin/verification-analytics", {
    token,
    query: { days },
  });
}
