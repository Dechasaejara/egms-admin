"use client";

import { useState } from "react";
import { getOidcUserManager, resetOidcUserManager } from "@/lib/auth/oidc-client";
import { getOidcRedirectUrlForBrowser } from "@/lib/auth/oidc-config";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { Spinner } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-keycloak-icon-svg">
      <circle cx="8" cy="12" r="3.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M10.5 12h9m-3-2.5v5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-keycloak-chevron-svg">
      <path
        d="M10 7l5 5-5 5"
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
      resetOidcUserManager();
      const manager = getOidcUserManager();
      await manager.removeUser();
      const redirectUri = getOidcRedirectUrlForBrowser();
      const configured = new URL(redirectUri);
      const envRedirect = process.env.NEXT_PUBLIC_OIDC_REDIRECT_URL?.trim();
      if (envRedirect) {
        try {
          const expected = new URL(envRedirect);
          if (expected.origin !== window.location.origin) {
            setError(
              t(locale, "login.oidcOriginMismatch", {
                required: expected.origin,
                current: window.location.origin,
              }),
            );
            setPending(false);
            return;
          }
        } catch {
          /* use browser origin callback below */
        }
      }
      if (configured.origin !== window.location.origin) {
        setError(t(locale, "login.oidcRedirectFailed"));
        setPending(false);
        return;
      }
      await manager.signinRedirect({
        state: safeRedirectPath(nextPath),
      });
    } catch {
      setError(t(locale, "login.oidcRedirectFailed"));
      setPending(false);
    }
  }

  return (
    <div className="login-oidc">
      <button
        type="button"
        className="login-keycloak-btn"
        onClick={onSignIn}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? (
          <>
            <Spinner className="spinner spinner-inline login-keycloak-spinner" />
            <span className="login-keycloak-label">{t(locale, "login.oidcRedirecting")}</span>
          </>
        ) : (
          <>
            <span className="login-keycloak-icon">
              <KeyIcon />
            </span>
            <span className="login-keycloak-label">{t(locale, "login.oidcSignIn")}</span>
            <span className="login-keycloak-chevron">
              <ChevronIcon />
            </span>
          </>
        )}
      </button>
      {error ? <p className="login-oidc-error">{error}</p> : null}
    </div>
  );
}
