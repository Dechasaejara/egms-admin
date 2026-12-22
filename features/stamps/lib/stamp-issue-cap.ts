import "server-only";

import { cache } from "react";
import { getSystemConfig } from "@/lib/api/admin"; // pragma: allowlist secret
import { query } from "@/lib/query";
import {
  businessStampOrderFromValue,
  type BusinessStampOrderValue,
  type MaxIssueQuantity,
} from "@/features/system-config/system-config";

export const loadBusinessStampOrderConfig = cache(
  async (): Promise<BusinessStampOrderValue | null> => {
    const result = await query((token) => getSystemConfig(token, "business.stampOrder"));
    if (!result.ok) return null;
    return businessStampOrderFromValue(result.data.value);
  },
);

export const loadMaxIssueQuantity = cache(async (): Promise<MaxIssueQuantity> => {
  const config = await loadBusinessStampOrderConfig();
  return config?.maxIssueQuantity ?? "max";
});
