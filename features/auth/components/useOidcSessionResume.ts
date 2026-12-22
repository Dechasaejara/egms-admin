"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "oidc-client-ts";
import { storeOidcSessionAction } from "@/features/auth/actions";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import {
  markOidcResumeAttempt,
  shouldAttemptOidcResume,
} from "@/lib/auth/oidc-callback-lock";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { isOidcSignedOut } from "@/lib/auth/signed-out";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { safeRedirectPath } from "@/lib/auth/access-token";
import { clearOidcCookieSyncThrottle } from "@/lib/auth/oidc-cookie-sync";

async function resolveResumeUser(
  manager: ReturnType<typeof getOidcUserManager>,
): Promise<User | null> {
  let user = await manager.getUser();
  if (user?.access_token && !user.expired) return user;
  /**
   * Soft session_renew often lands here with an expired oidc-client user while
   * Keycloak SSO is still alive — silent renew restores tokens; getUser alone
   * looked "logged out" and stranded the user on /login.
   */
  try {
    user = await manager.signinSilent();
  } catch {
    return null;
  }
  if (!user?.access_token || user.expired) return null;
  return user;
}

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

        const user = await resolveResumeUser(manager);
        if (!user) return;

        if (active) setCompleting(true);
        assertEgmsBearerToken(user.access_token);
        clearOidcCookieSyncThrottle();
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
