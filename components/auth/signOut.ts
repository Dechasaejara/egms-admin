"use client";

import { prepareLogoutAction } from "@/lib/actions/auth";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { clearOidcCookieSyncThrottle } from "@/lib/auth/oidc-cookie-sync";
import { markOidcSignedOut } from "@/lib/auth/signed-out";

const LOGIN_PATH = "/login";

async function clearOidcBrowserState() {
  clearOidcCookieSyncThrottle();
  markOidcSignedOut();
  try {
    await getOidcUserManager().removeUser();
  } catch {
    /* sessionStorage already cleared */
  }
}

/** EGMS POST /auth/logout first, then Keycloak signoutRedirect (update 11/FRONTEND_AUTH.md). */
export async function signOutOfApp() {
  const result = await prepareLogoutAction();
  if (result.oidc) {
    await clearOidcBrowserState();
    try {
      await getOidcUserManager().signoutRedirect();
      return;
    } catch {
      window.location.assign(LOGIN_PATH);
      return;
    }
  }
  window.location.assign(LOGIN_PATH);
}
