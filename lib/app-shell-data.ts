import "server-only";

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

export async function loadAppShellData(): Promise<AppShellData> {
  const [languages, platform] = await Promise.all([
    readLanguagesCached(),
    readPlatformStatusCached(),
  ]);

  return { languages, platform };
}
