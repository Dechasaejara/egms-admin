import "server-only";

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getProfile, getProfileForLogin } from "@/lib/api/auth";
import type { AuthUser } from "@/lib/api/types";

const PROFILE_REVALIDATE_SECONDS = 45;

function profileTokenTag(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 20);
}

async function readProfileCached(token: string): Promise<AuthUser> {
  const tag = profileTokenTag(token);
  return unstable_cache(async () => getProfile(token), ["egms-auth-me", tag], {
    revalidate: PROFILE_REVALIDATE_SECONDS,
  })();
}

/** Layout + pages — per-request dedupe + short cross-navigation cache (keyed by access token). */
export const getCachedUserProfile = cache(
  async (token: string): Promise<AuthUser> => readProfileCached(token),
);

/** Login / OIDC cookie store — fresh profile, tighter timeout + login retries. */
export async function getLoginUserProfile(token: string): Promise<AuthUser> {
  return getProfileForLogin(token);
}
