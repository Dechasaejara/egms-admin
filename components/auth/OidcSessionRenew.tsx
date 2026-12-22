"use client";

import { useEffect } from "react";
import type { User } from "oidc-client-ts";
import { syncOidcSessionAction } from "@/features/auth/actions";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { shouldSyncOidcCookies } from "@/lib/auth/oidc-cookie-sync";
import { isWithinFreshLoginWindow } from "@/lib/auth/complete-login-navigation";
import { getOidcUserManager } from "@/lib/auth/oidc-client";

async function syncUser(user: User | null | undefined, force = false) {
  if (!user?.access_token || user.expired) return;
  if (!shouldSyncOidcCookies(force)) return;
  try {
    assertEgmsBearerToken(user.access_token);
    await syncOidcSessionAction({
      accessToken: user.access_token,
      refreshToken: user.refresh_token,
      expiresIn: user.expires_in ?? 300,
    });
  } catch {
    /* navigation to /login or expired session — in-flight action may get a non-action response */
  }
}

/**
 * OIDC keepalive while the app shell is open (must be ≤ Keycloak SSO idle/max).
 * Keep under typical access-token lifetime so silent renew runs before expiry;
 * proxy still owns navigation-time refresh (no onAccessTokenExpiring).
 */
/** Keep under typical Keycloak access TTL so cookies stay ahead of proxy leeway. */
const OIDC_KEEPALIVE_MS = 2 * 60 * 1000;
/** Avoid silent-renew storms right after cookie login (full page navigation). */
const OIDC_KEEPALIVE_START_DELAY_MS = 20_000;

/** Keeps the Keycloak session alive (auth.md silent renew) and mirrors the access token into the httpOnly cookie. */
export function OidcSessionRenew() {
  useEffect(() => {
    const manager = getOidcUserManager();

    const renewSilent = () => {
      void manager
        .signinSilent()
        .then((user) => syncUser(user, true))
        .catch(() => {
          /* proxy refresh on next navigation persists cookies */
        });
    };

    const onLoaded = (user: User) => {
      /**
       * Throttled mirror only — silent renew below uses force=true so RT rotation
       * is not skipped. Forcing every userLoaded caused sync storms + stale-RT races.
       */
      void syncUser(user, false);
    };
    manager.events.addUserLoaded(onLoaded);

    void (async () => {
      if (isWithinFreshLoginWindow()) return;
      try {
        const user = await manager.getUser();
        if (user && !user.expired) {
          await syncUser(user);
        }
      } catch {
        /* httpOnly cookies + proxy refresh cover the first paint */
      }
    })();

    let keepaliveInterval: number | undefined;
    const keepaliveStart = window.setTimeout(() => {
      renewSilent();
      keepaliveInterval = window.setInterval(renewSilent, OIDC_KEEPALIVE_MS);
    }, OIDC_KEEPALIVE_START_DELAY_MS);

    return () => {
      window.clearTimeout(keepaliveStart);
      if (keepaliveInterval !== undefined) window.clearInterval(keepaliveInterval);
      manager.events.removeUserLoaded(onLoaded);
    };
  }, []);

  return null;
}
