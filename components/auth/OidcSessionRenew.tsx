"use client";

import { useEffect } from "react";
import type { User } from "oidc-client-ts";
import { syncOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { shouldSyncOidcCookies } from "@/lib/auth/oidc-cookie-sync";
import { getOidcUserManager } from "@/lib/auth/oidc-client";

async function syncUser(user: User | null | undefined, force = false) {
  if (!user?.access_token || user.expired) return;
  if (!shouldSyncOidcCookies(force)) return;
  try {
    assertEgmsBearerToken(user.access_token);
  } catch {
    return;
  }
  await syncOidcSessionAction({
    accessToken: user.access_token,
    refreshToken: user.refresh_token,
    expiresIn: user.expires_in ?? 300,
  });
}

/** Keeps the Keycloak session alive (auth.md silent renew) and mirrors the access token into the httpOnly cookie. */
export function OidcSessionRenew() {
  useEffect(() => {
    const manager = getOidcUserManager();
    const onLoaded = (user: User) => {
      void syncUser(user, true);
    };
    manager.events.addUserLoaded(onLoaded);

    void (async () => {
      try {
        let user = await manager.getUser();
        if (user?.expired) {
          user = await manager.signinSilent();
        }
        await syncUser(user, true);
      } catch {
        /* next protected navigation sends the user to login */
      }
    })();

    return () => {
      manager.events.removeUserLoaded(onLoaded);
    };
  }, []);

  return null;
}
