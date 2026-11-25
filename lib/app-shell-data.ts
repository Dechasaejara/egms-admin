import "server-only";

import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { PlatformStatus, ReferenceItem } from "@/lib/api/types";
import { readSystemStatus } from "@/lib/api/platform";
import { getLanguages } from "@/lib/api/reference";

const readPlatformStatusCached = unstable_cache(
  async (): Promise<PlatformStatus | null> => readSystemStatus(),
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

export type AppShellData = {
  languages: ReferenceItem[];
  platform: PlatformStatus | null;
};

/** Shared shell chrome — request-deduped; durable TTL via unstable_cache (EGMS §9.1). */
export const loadAppShellData = cache(async (): Promise<AppShellData> => {
  const [languages, platform] = await Promise.all([
    readLanguagesCached(),
    readPlatformStatusCached(),
  ]);

  return { languages, platform };
});

/** Language options for forms that share shell reference (e.g. /account) — not admin CRUD lists. */
export async function getShellLanguages(): Promise<ReferenceItem[]> {
  const { languages } = await loadAppShellData();
  return languages;
}
