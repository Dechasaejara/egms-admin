"use client";

import { prepareLogoutAction } from "@/lib/actions/auth";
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
    /* sessionStorage already cleared */
  }
}

/** EGMS POST /auth/logout, clear app cookies, then return to the login page (no Keycloak logout screen). */
export async function signOutOfApp() {
  const result = await prepareLogoutAction();
  if (result.oidc) {
    await clearOidcBrowserState();
  }
  window.location.assign(LOGIN_AFTER_SIGN_OUT);
}
