import "server-only";

import { cache } from "react";
import { getSystemConfig } from "@/lib/api/admin";
import { query } from "@/lib/query";
import {
  businessStampOrderFromValue,
  type MaxIssueQuantity,
} from "@/lib/system-config";

export const loadMaxIssueQuantity = cache(async (): Promise<MaxIssueQuantity> => {
  const result = await query((token) => getSystemConfig(token, "business.stampOrder"));
  if (!result.ok) return "max";
  return businessStampOrderFromValue(result.data.value).maxIssueQuantity ?? "max";
});
