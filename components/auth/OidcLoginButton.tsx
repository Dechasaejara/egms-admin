"use client";

import { useState } from "react";
import { clearOidcCallbackSessionLock } from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager, resetOidcUserManager } from "@/lib/auth/oidc-client";
import { clearOidcSignedOut } from "@/lib/auth/signed-out";
import { getOidcIssuer } from "@/lib/auth/oidc-config";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function OidcLoginButton({
  locale,
  nextPath = "/",
}: {
  locale: Locale;
  nextPath?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSignIn() {
    setPending(true);
    setError(null);
    try {
      if (!window.isSecureContext || !window.crypto?.subtle) {
        setError(t(locale, "login.oidcInsecureContext"));
        setPending(false);
        return;
      }
      clearOidcSignedOut();
      clearOidcCallbackSessionLock();
      resetOidcUserManager();
      const manager = getOidcUserManager();
      await manager.removeUser();
      await manager.signinRedirect({
        state: safeRedirectPath(nextPath),
      });
    } catch {
      const authority = getOidcIssuer();
      if (
        window.location.protocol === "https:" &&
        authority.toLowerCase().startsWith("http://")
      ) {
        setError(t(locale, "login.oidcKeycloakMixedContent", { authority }));
      } else {
        setError(t(locale, "login.oidcRedirectFailed"));
      }
      setPending(false);
    }
  }

  return (
    <div className="login-oidc">
      <Button
        type="button"
        variant="primary"
        layout="full"
        size="lg"
        className="login-oidc-signin"
        onClick={() => void onSignIn()}
        disabled={pending}
        loading={pending}
        loadingLabel={t(locale, "common.signingIn")}
      >
        {t(locale, "common.signIn")}
      </Button>
      {error ? <p className="login-oidc-error">{error}</p> : null}
    </div>
  );
}
