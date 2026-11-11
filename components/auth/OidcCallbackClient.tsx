"use client";

import { useEffect, useRef, useState } from "react";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { runOidcCallbackOnce } from "@/lib/auth/oidc-callback-run";
import {
  OIDC_CALLBACK_LOCK_KEY,
  OIDC_CALLBACK_NEXT_KEY,
  clearOidcCallbackSessionLock,
  oidcCallbackUrlHasAuthResponse,
} from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { t, type Locale } from "@/lib/i18n";
import { ButtonLink } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Feedback";

const PENDING_TTL_MS = 45_000;
const WAIT_DONE_MS = 200;

function readCallbackLock() {
  const raw = sessionStorage.getItem(OIDC_CALLBACK_LOCK_KEY);
  if (!raw) return { status: "none" as const };
  if (raw === "done") return { status: "done" as const };
  if (raw.startsWith("pending:")) {
    const ts = Number(raw.slice("pending:".length));
    if (Number.isFinite(ts) && Date.now() - ts < PENDING_TTL_MS) {
      return { status: "pending" as const };
    }
    sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
  }
  return { status: "none" as const };
}

function finishLoginFromStorage() {
  const next = safeRedirectPath(
    sessionStorage.getItem(OIDC_CALLBACK_NEXT_KEY) ?? undefined,
  );
  completeLoginNavigation(next);
}

function clearAuthCodeFromUrl() {
  window.history.replaceState(window.history.state, "", window.location.pathname);
}

export function OidcCallbackClient({ locale }: { locale: Locale }) {
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const freshAuthResponse = oidcCallbackUrlHasAuthResponse();
    if (freshAuthResponse) {
      clearOidcCallbackSessionLock();
    }

    const lock = readCallbackLock();
    if (lock.status === "done" && !freshAuthResponse) {
      finishLoginFromStorage();
      return;
    }
    if (lock.status === "pending") {
      const wait = window.setInterval(() => {
        if (readCallbackLock().status === "done") {
          window.clearInterval(wait);
          finishLoginFromStorage();
        }
      }, WAIT_DONE_MS);
      return () => window.clearInterval(wait);
    }

    let cancelled = false;
    const loc = () => localeRef.current;

    void runOidcCallbackOnce(OIDC_CALLBACK_LOCK_KEY, async () => {
      sessionStorage.setItem(OIDC_CALLBACK_LOCK_KEY, `pending:${Date.now()}`);
      try {
        const manager = getOidcUserManager();
        const user = await manager.signinRedirectCallback();
        clearAuthCodeFromUrl();
        if (!user?.access_token) {
          sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
          if (!cancelled) setError(t(loc(), "login.oidcNoAccessToken"));
          return;
        }
        try {
          assertEgmsBearerToken(user.access_token);
        } catch (e) {
          sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
          if (!cancelled) {
            setError(
              t(
                loc(),
                e instanceof Error && e.message === "ID_TOKEN_NOT_ALLOWED"
                  ? "login.oidcIdTokenRejected"
                  : e instanceof Error && e.message === "INVALID_EGMS_ACCESS_TOKEN"
                    ? "login.oidcInvalidAccessToken"
                    : "login.oidcNoAccessToken",
              ),
            );
          }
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
          sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
          if (!cancelled) setError(t(loc(), result.errorKey));
          return;
        }
        sessionStorage.setItem(OIDC_CALLBACK_NEXT_KEY, nextPath);
        sessionStorage.setItem(OIDC_CALLBACK_LOCK_KEY, "done");
        completeLoginNavigation(nextPath);
      } catch {
        sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
        if (!cancelled) setError(t(loc(), "login.oidcCallbackFailed"));
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="login-callback">
        <div className="login-alert" role="alert">
          <span className="login-alert-icon" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" className="login-alert-svg">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
              <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </span>
          <p>{error}</p>
        </div>
        <ButtonLink href="/login" layout="full" className="login-callback-action">
          {t(locale, "common.signIn")}
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="login-callback" role="status" aria-live="polite">
      <div className="login-callback-orbit" aria-hidden>
        <span className="login-callback-ring" />
        <Spinner className="spinner login-callback-spinner" />
      </div>
      <h1 className="login-welcome">{t(locale, "login.oidcCallbackTitle")}</h1>
      <p className="login-welcome-lead">{t(locale, "login.oidcCompleting")}</p>
    </div>
  );
}
