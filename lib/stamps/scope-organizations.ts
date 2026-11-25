import "server-only";

import { cache } from "react";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { query } from "@/lib/query";

/** One org-picker fetch per request across stamp orders / batches / inventory. */
export const queryStampScopeOrganizations = cache(async () => {
  return query((token) => listOrganizationsForScopePicker(token));
});

/** Shares the same request-scoped fetch as {@link queryStampScopeOrganizations}. */
export const loadStampScopeOrganizations = cache(async (token: string) => {
  const result = await queryStampScopeOrganizations();
  if (result.ok) return result.data;
  return listOrganizationsForScopePicker(token);
});
