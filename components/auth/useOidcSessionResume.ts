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
import { safeRedirectPath } from "@/lib/auth/access-token";

/** Silent SSO resume — drives the primary sign-in button loading state (no layout swap). */
export function useOidcSessionResume(nextPath: string, enabled: boolean) {
  const started = useRef(false);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (!enabled || started.current || !shouldAttemptOidcResume()) return;
    started.current = true;
    let active = true;

    void (async () => {
      let keepLoading = false;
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

        if (active) setCompleting(true);
        assertEgmsBearerToken(user.access_token);
        const result = await storeOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token ?? "",
          expiresIn: user.expires_in ?? 300,
          nextPath: safeRedirectPath(nextPath),
        });
        if (result.errorKey) return;
        markOidcResumeAttempt();
        keepLoading = true;
        completeLoginNavigation(result.nextPath ?? "/");
      } catch (e) {
        const manager = getOidcUserManager();
        const wrongClient =
          e instanceof Error &&
          (e.message === "INVALID_EGMS_ACCESS_TOKEN" ||
            e.message === "ID_TOKEN_NOT_ALLOWED");
        if (wrongClient) {
          void manager.removeUser();
        }
      } finally {
        if (active && !keepLoading) setCompleting(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [enabled, nextPath]);

  return completing;
}