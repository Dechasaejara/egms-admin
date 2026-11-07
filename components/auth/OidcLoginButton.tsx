"use client";

import { useState } from "react";
import { getOidcUserManager, resetOidcUserManager } from "@/lib/auth/oidc-client";
import { clearOidcSignedOut } from "@/lib/auth/signed-out";
import { getOidcIssuer } from "@/lib/auth/oidc-config";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

function SignInIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-signin-icon-svg">
      <path
        d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 12H3m0 0 4-4M3 12l4 4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
        icon={
          <span className="login-signin-icon" aria-hidden>
            <SignInIcon />
          </span>
        }
      >
        {t(locale, "common.signIn")}
      </Button>
      {error ? <p className="login-oidc-error">{error}</p> : null}
    </div>
  );
}
