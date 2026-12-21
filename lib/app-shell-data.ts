import "server-only";

import { cache } from "react";
import { io, unstable_cache } from "next/cache";
import type { PlatformStatus, ReferenceItem } from "@/lib/api/types";
import { readSystemStatus } from "@/lib/api/platform";
import { getLanguages } from "@/lib/api/reference";

const PLATFORM_TTL_MS = 60_000;
const LANGUAGES_TTL_MS = 300_000;

type Mem<T> = { value: T; expiresAt: number };

type ShellMem = {
  platform: Mem<PlatformStatus | null> | null;
  languages: Mem<ReferenceItem[]> | null;
};

const g = globalThis as typeof globalThis & { __egmsShellMem?: ShellMem };

function shellMem(): ShellMem {
  if (!g.__egmsShellMem) {
    g.__egmsShellMem = { platform: null, languages: null };
  }
  return g.__egmsShellMem;
}

const readPlatformStatusCached = unstable_cache(
  async (): Promise<PlatformStatus | null> => {
    try {
      return await readSystemStatus();
    } catch {
      return null;
    }
  },
  ["egms-platform-status"],
  { revalidate: 60 },
);

const readLanguagesCached = unstable_cache(
  async (): Promise<ReferenceItem[]> => {
    try {
      return await getLanguages();
    } catch {
      return [];
    }
  },
  ["egms-reference-languages"],
  { revalidate: 300, tags: ["reference"] },
);

async function readPlatformStatus(): Promise<PlatformStatus | null> {
  const mem = shellMem();
  const now = Date.now();
  if (mem.platform && mem.platform.expiresAt > now) return mem.platform.value;
  const value = await readPlatformStatusCached();
  mem.platform = { value, expiresAt: now + PLATFORM_TTL_MS };
  return value;
}

async function readLanguages(): Promise<ReferenceItem[]> {
  const mem = shellMem();
  const now = Date.now();
  if (mem.languages && mem.languages.expiresAt > now) return mem.languages.value;
  const value = await readLanguagesCached();
  mem.languages = { value, expiresAt: now + LANGUAGES_TTL_MS };
  return value;
}

export type AppShellData = {
  languages: ReferenceItem[];
  platform: PlatformStatus | null;
};

/**
 * Shared shell chrome.
 * - React `cache`: one load per request
 * - `globalThis` TTL: skip gateway on hard refresh within 60s / 5m (survives HMR better than module `let`)
 * First cold load always hits the gateway once per key — TTL only helps the *next* refresh.
 */
export const loadAppShellData = cache(async (): Promise<AppShellData> => {
  await io();
  const [languages, platform] = await Promise.all([
    readLanguages(),
    readPlatformStatus(),
  ]);
  return { languages, platform };
});

export async function getShellLanguages(): Promise<ReferenceItem[]> {
  const { languages } = await loadAppShellData();
  return languages;
}
