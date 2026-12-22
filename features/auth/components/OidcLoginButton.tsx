"use client";

import { useState } from "react";
import { clearOidcCallbackSessionLock } from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager, resetOidcUserManager } from "@/lib/auth/oidc-client";
import { clearOidcSignedOut } from "@/lib/auth/signed-out";
import { getOidcIssuerForBrowser } from "@/lib/auth/oidc-config";
import { safeRedirectPath } from "@/lib/auth/access-token";
import { Button } from "@dechasaejara/react";
import { LoginArrowForwardIcon } from "@/features/auth/components/LoginIcons";
import { LoginSignInTypewriter } from "@/features/auth/components/LoginSignInTypewriter";
import { t, type Locale } from "@/lib/i18n";

export function OidcLoginButton({
  locale,
  nextPath = "/",
  resumeCompleting = false,
}: {
  locale: Locale;
  nextPath?: string;
  resumeCompleting?: boolean;
}) {
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = redirecting || resumeCompleting;
  const loadingLabel = resumeCompleting
    ? t(locale, "login.oidcResumingSession")
    : t(locale, "common.signingIn");

  async function onSignIn() {
    setRedirecting(true);
    setError(null);
    try {
      if (!window.isSecureContext || !window.crypto?.subtle) {
        setError(t(locale, "login.oidcInsecureContext"));
        setRedirecting(false);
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
      const authority = getOidcIssuerForBrowser();
      const mixedContent =
        window.location.protocol === "https:" &&
        authority.toLowerCase().startsWith("http://");
      setError(
        t(
          locale,
          mixedContent
            ? "login.oidcKeycloakMixedContent"
            : "login.oidcRedirectFailed",
        ),
      );
      setRedirecting(false);
    }
  }

  return (
    <div className="login-oidc login-oidc-stage">
      <Button
        type="button"
        variant="primary"
        size="lg"
        fullWidth
        className="login-oidc-signin"
        trailingIcon={busy ? undefined : <LoginArrowForwardIcon />}
        onClick={() => void onSignIn()}
        disabled={busy}
        loading={busy}
        loadingText={loadingLabel}
        aria-busy={busy}
      >
        <LoginSignInTypewriter
          locale={locale}
          text={t(locale, "login.oidcSignIn")}
          animate={!busy}
        />
      </Button>
      {error ? <p className="login-oidc-error">{error}</p> : null}
    </div>
  );
}