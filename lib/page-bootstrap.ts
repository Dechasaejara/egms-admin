import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { requireAdminPortalSession, requireSession, type Session } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n";

export type PageBootstrap = {
  locale: Locale;
  session: Session;
  pathname: string;
};

/** Parallel session + locale + pathname — deduped per request (layout + page). */
export const loadPageBootstrap = cache(
  async (adminPortal = false): Promise<PageBootstrap> => {
    const sessionPromise = adminPortal ? requireAdminPortalSession() : requireSession();
    const [locale, session, pathname] = await Promise.all([
      getLocale(),
      sessionPromise,
      headers().then((store) => store.get("x-pathname") ?? "/"),
    ]);
    return { locale, session, pathname };
  },
);
