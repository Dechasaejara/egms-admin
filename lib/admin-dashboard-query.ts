import "server-only";

import { cache } from "react";
import { getAdminDashboard } from "@/lib/api/dashboard";
import { query } from "@/lib/query";

/** One `GET /dashboard/admin` per request — shared by overview panels. */
export const loadAdminDashboard = cache(async () => {
  return query((token) => getAdminDashboard(token));
});
