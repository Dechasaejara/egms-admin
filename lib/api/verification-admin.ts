import "server-only";

import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import type { VerificationAnalytics, VerificationRiskConfig } from "@/lib/api/types";

export const getVerificationRiskConfig = cache(async function getVerificationRiskConfig(
  token: string,
) {
  return apiRequest<VerificationRiskConfig>("/admin/verification-risk-config", { token });
});

export function updateVerificationRiskConfig(
  token: string,
  input: VerificationRiskConfig,
) {
  return apiRequest<VerificationRiskConfig>("/admin/verification-risk-config", {
    method: "PATCH",
    token,
    body: input,
  });
}

export function getVerificationAnalytics(token: string, days = 7) {
  return apiRequest<VerificationAnalytics>("/admin/verification-analytics", {
    token,
    query: { days },
  });
}
