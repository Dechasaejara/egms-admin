"use client";

import { prepareLogoutAction } from "@/lib/actions/auth";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import {
  buildKeycloakLogoutUrl,
  getOidcPostLogoutRedirectUrlForBrowser,
} from "@/lib/auth/oidc-config";
import { markOidcSignedOut } from "@/lib/auth/signed-out";

export async function signOutOfApp() {
  const result = await prepareLogoutAction();
  if (!result.oidc) {
    window.location.assign("/login");
    return;
  }

  markOidcSignedOut();
  try {
    const manager = getOidcUserManager();
    await manager.signoutRedirect();
  } catch {
    try {
      await getOidcUserManager().removeUser();
    } catch {
      /* storage already empty */
    }
    window.location.assign(
      buildKeycloakLogoutUrl(getOidcPostLogoutRedirectUrlForBrowser()),
    );
  }
}
