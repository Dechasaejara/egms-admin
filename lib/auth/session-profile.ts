import "server-only";

import { cache } from "react";
import { getProfileForLogin } from "@/lib/api/auth";
import type { AuthUser } from "@/lib/api/types";

/** Per-request dedupe only — do not use unstable_cache (stale / wrong user across navigations). */
export const getCachedUserProfile = cache(
  async (token: string): Promise<AuthUser> => getProfileForLogin(token),
);
