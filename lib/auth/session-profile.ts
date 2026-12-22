import "server-only";

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getProfileForLogin, getProfileOnce } from "@/features/auth/api";
import { isPermanentAuthRejection } from "@/lib/auth/permanent-auth-rejection";
import { rememberStickyProfile, stickyProfileForToken } from "@/lib/auth/sticky-profile";
import type { AuthUser } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";

const PROFILE_REVALIDATE_SECONDS = 45;
/** After OIDC/password login, avoid a second stacked /auth/me on the first app shell load. */
const POST_LOGIN_STICKY_MS = 120_000;

function profileTokenTag(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 20);
}

async function readProfileCached(token: string): Promise<AuthUser> {
  const freshSticky = stickyProfileForToken(token, POST_LOGIN_STICKY_MS);
  if (freshSticky) return freshSticky;
  const tag = profileTokenTag(token);
  return unstable_cache(
    async () => {
      try {
        const user = await getProfileOnce(token);
        rememberStickyProfile(token, user);
        return user;
      } catch (error) {
        if (isPermanentAuthRejection(error)) throw error;
        if (error instanceof ApiError && error.isUnauthorized) throw error;
        const sticky = stickyProfileForToken(token);
        if (sticky) return sticky;
        throw error;
      }
    },
    ["egms-auth-me", tag],
    {
      revalidate: PROFILE_REVALIDATE_SECONDS,
    },
  )();
}

/** Layout + pages — per-request dedupe + short cross-navigation cache (keyed by access token). */
export const getCachedUserProfile = cache(
  async (token: string): Promise<AuthUser> => readProfileCached(token),
);

/** Login / OIDC cookie store — fresh profile, tighter timeout + login retries. */
export async function getLoginUserProfile(token: string): Promise<AuthUser> {
  const user = await getProfileForLogin(token);
  rememberStickyProfile(token, user);
  return user;
}
