import "server-only";

import { cache } from "react";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { query } from "@/lib/query";

/** One org-picker fetch per request across stamp orders / batches / inventory. */
export const queryStampScopeOrganizations = cache(async () => {
  return query((token) => listOrganizationsForScopePicker(token));
});

export const loadStampScopeOrganizations = cache(async (token: string) => {
  return listOrganizationsForScopePicker(token);
});
