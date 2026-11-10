"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { isOidcSignedOut } from "@/lib/auth/signed-out";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { LoadingIndicator } from "@/components/ui/Feedback";
import { t, type Locale } from "@/lib/i18n";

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
  const router = useRouter();
  const started = useRef(false);
  const [resuming, setResuming] = useState(!skip);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    void (async () => {
      try {
        const manager = getOidcUserManager();
        if (skip || isOidcSignedOut()) {
          await manager.removeUser();
          return;
        }
        let user = await manager.getUser();
        if (!user || user.expired) {
          user = await manager.signinSilent();
        }
        if (!user?.access_token) return;
        assertEgmsBearerToken(user.access_token);
        const result = await storeOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token ?? "",
          expiresIn: user.expires_in ?? 300,
          nextPath: safeRedirectPath(nextPath),
        });
        if (result.errorKey) return;
        completeLoginNavigation(result.nextPath ?? "/");
      } catch {
        /* no Keycloak session — the sign-in button stays */
      } finally {
        setResuming(false);
      }
    })();
  }, [nextPath, router, skip]);

  if (!resuming || skip) return null;

  return (
    <div className="login-session-resume">
      <LoadingIndicator
        layout="compact"
        size="sm"
        label={t(locale, "login.oidcResumingSession")}
      />
    </div>
  );
}
