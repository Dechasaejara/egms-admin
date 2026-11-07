import "server-only";

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { getProfile } from "@/lib/api/auth";
import type { AuthUser } from "@/lib/api/types";

const PROFILE_CACHE_SECONDS = 20;

function profileCacheTag(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 16);
}

export async function getCachedUserProfile(token: string): Promise<AuthUser> {
  const tag = profileCacheTag(token);
  return unstable_cache(async () => getProfile(token), ["egms-auth-me", tag], {
    revalidate: PROFILE_CACHE_SECONDS,
  })();
}
