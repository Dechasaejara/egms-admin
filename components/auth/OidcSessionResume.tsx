"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { storeOidcSessionAction } from "@/lib/actions/auth";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import { isOidcSignedOut } from "@/lib/auth/signed-out";
import { safeRedirectPath } from "@/lib/auth-refresh";

/** If Keycloak still has a session, renew it instead of showing the login form again. */
export function OidcSessionResume({
  nextPath,
  skip,
}: {
  nextPath: string;
  skip?: boolean;
}) {
  const router = useRouter();
  const started = useRef(false);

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
        router.replace(result.nextPath ?? "/");
        router.refresh();
      } catch {
        /* no Keycloak session — the sign-in button stays */
      }
    })();
  }, [nextPath, router, skip]);

  return null;
}
