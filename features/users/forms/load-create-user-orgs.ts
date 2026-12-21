"use server";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { query, type QueryResult } from "@/lib/query";
import type { Organization } from "@/lib/api/types";

export async function loadCreateUserOrganizations(): Promise<
  QueryResult<Organization[]>
> {
  return query((token) => listOrganizationsForScopePicker(token));
}
