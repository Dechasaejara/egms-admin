"use client";

import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import {
  getOidcClientId,
  getOidcIssuer,
  getOidcPostLogoutRedirectUrl,
  getOidcRedirectUrl,
  getOidcSilentRenewUrl,
} from "@/lib/auth/oidc-config";

let userManager: UserManager | null = null;
let userManagerKey = "";

function oidcSettingsKey() {
  return [
    getOidcIssuer(),
    getOidcClientId(),
    getOidcRedirectUrl(),
    getOidcSilentRenewUrl(),
    getOidcPostLogoutRedirectUrl(),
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
      authority: getOidcIssuer(),
      client_id: getOidcClientId(),
      redirect_uri: getOidcRedirectUrl(),
      silent_redirect_uri: getOidcSilentRenewUrl(),
      post_logout_redirect_uri: getOidcPostLogoutRedirectUrl(),
      response_type: "code",
      scope: "openid profile email",
      automaticSilentRenew: true,
      userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    });
  }
  return userManager;
}
