import "server-only";

import { unstable_cache } from "next/cache";
import type { PlatformStatus, ReferenceItem } from "@/lib/api/types";
import { readSystemStatus } from "@/lib/api/platform";
import { getLanguages } from "@/lib/api/reference";

const readPlatformStatusCached = unstable_cache(
  async (): Promise<PlatformStatus | null> => readSystemStatus(),
  ["egms-platform-status"],
  { revalidate: 30 },
);

/** Uses fetch cache on `getLanguages` only — avoid stacking `unstable_cache` (noisy revalidate + gateway timeouts). */
async function readLanguagesForShell(): Promise<ReferenceItem[]> {
  try {
    return await getLanguages();
  } catch {
    return [];
  }
}

export type AppShellData = {
  languages: ReferenceItem[];
  platform: PlatformStatus | null;
};

export async function loadAppShellData(): Promise<AppShellData> {
  const [languages, platform] = await Promise.all([
    readLanguagesForShell(),
    readPlatformStatusCached(),
  ]);

  return { languages, platform };
}
