"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { t, type Locale } from "@/lib/i18n";
import { ButtonLink } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Feedback";

export function OidcCallbackClient({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const exchangeStarted = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const lockKey = `egms_oidc_cb${window.location.search}`;
    if (sessionStorage.getItem(lockKey) === "done") {
      router.replace("/");
      return;
    }
    if (exchangeStarted.current || sessionStorage.getItem(lockKey) === "pending") {
      return;
    }
    exchangeStarted.current = true;
    sessionStorage.setItem(lockKey, "pending");

    (async () => {
      try {
        const manager = getOidcUserManager();
        const user = await manager.signinRedirectCallback();
        if (!user?.access_token) {
          if (!cancelled) setError(t(locale, "login.oidcNoAccessToken"));
          return;
        }
        try {
          assertEgmsBearerToken(user.access_token);
        } catch (e) {
          if (!cancelled) {
            setError(
              t(
                locale,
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
        const result = await storeOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token ?? "",
          expiresIn: user.expires_in ?? 300,
          nextPath: safeRedirectPath(
            typeof user.state === "string" ? user.state : undefined,
          ),
        });
        if (result.errorKey && !cancelled) {
          setError(t(locale, result.errorKey));
          return;
        }
        sessionStorage.setItem(lockKey, "done");
        router.replace(result.nextPath ?? "/");
        router.refresh();
      } catch {
        sessionStorage.removeItem(lockKey);
        if (!cancelled) setError(t(locale, "login.oidcCallbackFailed"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locale, router]);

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
