"use client";

import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import {
  getOidcClientId,
  getOidcIssuerForBrowser,
  getOidcPostLogoutRedirectUrlForBrowser,
  getOidcRedirectUrlForBrowser,
  getOidcSilentRenewUrlForBrowser,
} from "@/lib/auth/oidc-config";

let userManager: UserManager | null = null;
let userManagerKey = "";

function oidcSettingsKey() {
  return [
    getOidcIssuerForBrowser(),
    getOidcClientId(),
    getOidcRedirectUrlForBrowser(),
    getOidcSilentRenewUrlForBrowser(),
    getOidcPostLogoutRedirectUrlForBrowser(),
  ].join("|");
}

export function resetOidcUserManager() {
  userManager = null;
  userManagerKey = "";
}

export function getOidcUserManager() {
  if (typeof window === "undefined") {
    throw new Error("OIDC user manager is browser-only");
  }
  const key = oidcSettingsKey();
  if (!userManager || userManagerKey !== key) {
    userManagerKey = key;
    userManager = new UserManager({
      authority: getOidcIssuerForBrowser(),
      // update 11/FRONTEND_AUTH.md — admin portal uses egms-admin, not egms-web (API audience only).
      client_id: getOidcClientId(),
      redirect_uri: getOidcRedirectUrlForBrowser(),
      silent_redirect_uri: getOidcSilentRenewUrlForBrowser(),
      post_logout_redirect_uri: getOidcPostLogoutRedirectUrlForBrowser(),
      response_type: "code",
      scope: "openid profile email",
      /** Off here — `OidcSessionRenew` + proxy refresh; avoids /token storms on /callback. */
      automaticSilentRenew: false,
      accessTokenExpiringNotificationTimeInSeconds: 300,
      silentRequestTimeoutInSeconds: 30,
      userStore: new WebStorageStateStore({ store: window.localStorage, prefix: "egms_oidc_" }),
    });
  }
  return userManager;
}
