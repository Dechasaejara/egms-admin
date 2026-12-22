"use client";

import { useEffect, useRef } from "react";
import { syncOidcSessionAction } from "@/features/auth/actions";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { getOidcUserManager } from "@/lib/auth/oidc-client";

export function SilentRenewClient() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        const manager = getOidcUserManager();
        await manager.signinSilentCallback();
        const user = await manager.getUser();
        if (!user?.access_token) return;
        assertEgmsBearerToken(user.access_token);
        await syncOidcSessionAction({
          accessToken: user.access_token,
          refreshToken: user.refresh_token,
          expiresIn: user.expires_in ?? 300,
        });
      } catch {
        /* silent renew failures are handled on next API 401 */
      }
    })();
  }, []);

  return null;
}
