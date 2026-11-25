import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { requireAdminPortalSession, type Session } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n";

export type PageBootstrap = {
  locale: Locale;
  session: Session;
  pathname: string;
};

/** Parallel session + locale + pathname — deduped per request (layout + page). */
/** Always enforces `canAccessAdminPortal` — this app is super-admin only. */
export const loadPageBootstrap = cache(
  async (_adminPortal = true): Promise<PageBootstrap> => {
    const [locale, session, pathname] = await Promise.all([
      getLocale(),
      requireAdminPortalSession(),
      headers().then((store) => store.get("x-pathname") ?? "/"),
    ]);
    return { locale, session, pathname };
  },
);
