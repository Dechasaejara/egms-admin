import "server-only";

import type { AuthUser } from "@/lib/api/types";
import { createHash } from "node:crypto";

const STICKY_TTL_MS = 30 * 60 * 1000;

type StickyEntry = { user: AuthUser; at: number };

const byTokenTag = new Map<string, StickyEntry>();

function tokenTag(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 20);
}

export function rememberStickyProfile(token: string, user: AuthUser) {
  byTokenTag.set(tokenTag(token), { user, at: Date.now() });
}

export function stickyProfileForToken(
  token: string,
  maxAgeMs: number = STICKY_TTL_MS,
): AuthUser | undefined {
  const entry = byTokenTag.get(tokenTag(token));
  if (!entry) return undefined;
  const ageMs = Date.now() - entry.at;
  if (ageMs > STICKY_TTL_MS) {
    byTokenTag.delete(tokenTag(token));
    return undefined;
  }
  if (ageMs > maxAgeMs) return undefined;
  return entry.user;
}