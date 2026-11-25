"use client";

import { useEffect, useRef, useState } from "react";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { runOidcCallbackOnce } from "@/lib/auth/oidc-callback-run";
import {
  OIDC_CALLBACK_LOCK_KEY,
  OIDC_CALLBACK_NEXT_KEY,
  clearOidcCallbackSessionLock,
} from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { safeRedirectPath } from "@/lib/auth/access-token";
import { t, type Locale } from "@/lib/i18n";
import { Button, ButtonLink } from "@/components/ui/Button";
import { LoginShieldIcon } from "@/components/auth/LoginIcons";

const CALLBACK_TIMEOUT_MS = 45_000;

function clearAuthCodeFromUrl() {
  window.history.replaceState(window.history.state, "", window.location.pathname);
}

function callbackErrorDetail(error: unknown) {
  if (error instanceof Error) return error.message;
  return String(error);
}

function isOidcStateOrGrantError(message: string) {
  return /state|verifier|nonce|mismatch|invalid.?grant|authorization code|no matching/i.test(
    message,
  );
}

export function OidcCallbackClient({ locale }: { locale: Locale }) {
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const effectRan = useRef(false);

  useEffect(() => {
    if (effectRan.current) return;
    effectRan.current = true;

    const loc = () => localeRef.current;
    const params = new URLSearchParams(window.location.search);

    if (params.has("error")) {
      const description = params.get("error_description")?.trim();
      setError(description || t(loc(), "login.oidcCallbackFailed"));
      return;
    }

    if (!params.has("code")) {
      setError(t(loc(), "login.oidcCallbackFailed"));
      return;
    }

    clearOidcCallbackSessionLock();

    const timeout = window.setTimeout(() => {
      setError(t(loc(), "login.oidcCallbackFailed"));
      setErrorDetail("timeout");
    }, CALLBACK_TIMEOUT_MS);

    void runOidcCallbackOnce(OIDC_CALLBACK_LOCK_KEY, async () => {
      try {
        const manager = getOidcUserManager();
        const user = await manager.signinRedirectCallback();
        clearAuthCodeFromUrl();
        if (!user?.access_token) {
          setError(t(loc(), "login.oidcNoAccessToken"));
          return;
        }
        try {
          assertEgmsBearerToken(user.access_token);
        } catch (e) {
          await manager.removeUser().catch(() => undefined);
          const key =
            e instanceof Error && e.message === "ID_TOKEN_NOT_ALLOWED"
              ? "login.oidcIdTokenRejected"
              : e instanceof Error && e.message === "INVALID_EGMS_ACCESS_TOKEN"
                ? "login.oidcInvalidAccessToken"
                : "login.oidcNoAccessToken";
          setError(t(loc(), key));
          return;
        }
        const nextPath = safeRedirectPath(
          typeof user.state === "string" ? user.state : undefined,
        );
        const result = await storeOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token ?? "",
          expiresIn: user.expires_in ?? 300,
          nextPath,
        });
        if (result.errorKey) {
          setError(t(loc(), result.errorKey));
          return;
        }
        window.clearTimeout(timeout);
        sessionStorage.setItem(OIDC_CALLBACK_NEXT_KEY, nextPath);
        completeLoginNavigation(result.nextPath ?? nextPath);
      } catch (e) {
        window.clearTimeout(timeout);
        const detail = callbackErrorDetail(e);
        setErrorDetail(detail);
        setError(
          isOidcStateOrGrantError(detail)
            ? t(loc(), "login.oidcStateMismatch")
            : t(loc(), "login.oidcCallbackFailed"),
        );
      }
    });

    return () => {
      window.clearTimeout(timeout);
    };
  }, []);

  return (
    <section className="login-signin-panel" aria-labelledby="login-signin-heading">
      <h2 id="login-signin-heading" className="login-signin-title">
        {t(locale, "login.signInTitle")}
      </h2>
      <p className="login-signin-lead">{t(locale, "login.body")}</p>

      <div className="login-auth-stack">
        {error ? (
          <>
            <div className="login-alert" role="alert">
              <span className="login-alert-icon" aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                  <path
                    d="M12 8v5M12 16h.01"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <div>
                <p>{error}</p>
                {errorDetail && errorDetail !== "timeout" ? (
                  <p className="login-alert-detail">{errorDetail}</p>
                ) : null}
              </div>
            </div>
            <ButtonLink href="/login" layout="full" size="lg" className="login-oidc-signin">
              {t(locale, "common.signIn")}
            </ButtonLink>
          </>
        ) : (
          <div className="login-oidc login-oidc-stage" role="status" aria-live="polite">
            <Button
              type="button"
              variant="primary"
              layout="full"
              size="lg"
              className="login-oidc-signin"
              disabled
              loading
              loadingLabel={t(locale, "login.oidcCompleting")}
              aria-busy
            >
              {t(locale, "login.oidcSignIn")}
            </Button>
          </div>
        )}

        <p className="login-security-notice">
          <span className="login-security-icon">
            <LoginShieldIcon />
          </span>
          <span>{t(locale, "login.oidcOnlyHint")}</span>
        </p>
      </div>
    </section>
  );
}
