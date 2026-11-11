"use client";

import { useEffect, useRef, useState } from "react";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import {
  markOidcResumeAttempt,
  shouldAttemptOidcResume,
} from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { isOidcSignedOut } from "@/lib/auth/signed-out";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { LoadingIndicator } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

/** Avoid banner flash on fast "no SSO session" — show UI only if resume takes longer. */
const RESUME_UI_DELAY_MS = 500;

/** If Keycloak still has a session, renew it instead of showing the login form again. */
export function OidcSessionResume({
  locale,
  nextPath,
  skip,
}: {
  locale: Locale;
  nextPath: string;
  skip?: boolean;
}) {
  const started = useRef(false);
  const [showResumeUi, setShowResumeUi] = useState(false);

  useEffect(() => {
    if (started.current || skip || !shouldAttemptOidcResume()) return;
    started.current = true;

    const showTimer = window.setTimeout(() => {
      setShowResumeUi(true);
    }, RESUME_UI_DELAY_MS);

    void (async () => {
      try {
        const manager = getOidcUserManager();
        if (isOidcSignedOut()) {
          await manager.removeUser();
          return;
        }

        const user = await manager.getUser();
        if (!user?.access_token || user.expired) {
          return;
        }

        assertEgmsBearerToken(user.access_token);
        const result = await storeOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token ?? "",
          expiresIn: user.expires_in ?? 300,
          nextPath: safeRedirectPath(nextPath),
        });
        if (result.errorKey) return;
        markOidcResumeAttempt();
        completeLoginNavigation(result.nextPath ?? "/");
      } catch {
        /* no Keycloak session — the sign-in button stays */
      } finally {
        window.clearTimeout(showTimer);
        setShowResumeUi(false);
      }
    })();

    return () => {
      window.clearTimeout(showTimer);
    };
  }, [nextPath, skip]);

  if (!showResumeUi) return null;

  return (
    <div className="login-session-resume" role="status" aria-live="polite">
      <LoadingIndicator
        layout="compact"
        size="sm"
        label={t(locale, "login.oidcResumingSession")}
      />
    </div>
  );
}
