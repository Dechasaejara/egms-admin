"use client";

import { prepareLogoutAction } from "@/features/auth/actions";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { clearOidcCookieSyncThrottle } from "@/lib/auth/oidc-cookie-sync";
import { markOidcSignedOut } from "@/lib/auth/signed-out";

const LOGIN_AFTER_SIGN_OUT = "/login?signed_out=1";

async function clearOidcBrowserState() {
  clearOidcCookieSyncThrottle();
  markOidcSignedOut();
  try {
    await getOidcUserManager().removeUser();
  } catch {
    /* sessionStorage / localStorage already cleared */
  }
}

/**
 * EGMS POST /auth/logout (audit + sid denylist), clear app cookies, then Keycloak
 * RP-initiated logout so the next sign-in gets a new sid (FRONTEND_AUTH.md).
 * Skipping IdP logout reuses the denylisted sid → 401 Session ended on /auth/me.
 */
export async function signOutOfApp() {
  const result = await prepareLogoutAction();
  if (result.oidc) {
    clearOidcCookieSyncThrottle();
    markOidcSignedOut();
    try {
      const manager = getOidcUserManager();
      const user = await manager.getUser();
      await manager.signoutRedirect({
        id_token_hint: user?.id_token,
        post_logout_redirect_uri: `${window.location.origin.replace(/\/$/, "")}${LOGIN_AFTER_SIGN_OUT}`,
      });
      return;
    } catch {
      await clearOidcBrowserState();
    }
  }
  // Hard navigation after logout clears client auth state; soft router.push would leave stale OIDC caches.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional full reload
  window.location.assign(LOGIN_AFTER_SIGN_OUT);
}
