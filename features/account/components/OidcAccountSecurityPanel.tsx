"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { storeOidcSessionAction } from "@/features/auth/actions";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { getOidcUserManager } from "@/lib/auth/oidc-client";
import {
  oidcAccountSecurityRedirectUrl,
  parseKcActionStatus,
  type OidcAccountAction,
} from "@/lib/auth/oidc-account-security";
import { LoginAlert } from "@/features/auth/components/LoginAlert";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@dechasaejara/react";
import { t, type Locale } from "@/lib/i18n";

function clearOidcCallbackQuery() {
  const url = new URL(window.location.href);
  url.search = "";
  window.history.replaceState(window.history.state, "", url.pathname);
}

export function OidcAccountSecurityPanel({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, setPending] = useState<OidcAccountAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [status, setStatus] = useState<ReturnType<typeof parseKcActionStatus>>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const kcStatus = parseKcActionStatus(params);
    if (kcStatus && !params.has("code")) {
      handledRef.current = true;
      setStatus(kcStatus);
      clearOidcCallbackQuery();
      return;
    }
    if (!params.has("code") || params.has("error")) {
      if (params.has("error")) {
        handledRef.current = true;
        setErrorKey("account.idpActionFailed");
        clearOidcCallbackQuery();
      }
      return;
    }

    handledRef.current = true;
    setBusy(true);
    const redirectUri = oidcAccountSecurityRedirectUrl(window.location.origin);

    void (async () => {
      try {
        const manager = getOidcUserManager();
        const user = await manager.signinRedirectCallback();
        const kcAfter = parseKcActionStatus(new URLSearchParams(window.location.search));
        clearOidcCallbackQuery();
        if (kcAfter) setStatus(kcAfter);

        if (user?.access_token) {
          assertEgmsBearerToken(user.access_token);
          const result = await storeOidcSessionAction({
            accessToken: user.access_token,
            refreshToken: user.refresh_token ?? "",
            expiresIn: user.expires_in ?? 300,
            nextPath: "/account/security",
          });
          if (result.errorKey) {
            setErrorKey(result.errorKey);
          } else {
            router.refresh();
          }
        }
      } catch {
        setErrorKey("account.idpActionFailed");
        clearOidcCallbackQuery();
      } finally {
        setBusy(false);
      }
    })();
  }, [router]);

  async function startAction(action: OidcAccountAction) {
    setPending(action);
    setErrorKey(null);
    try {
      if (!window.isSecureContext || !window.crypto?.subtle) {
        setErrorKey("login.oidcInsecureContext");
        return;
      }
      const manager = getOidcUserManager();
      const redirectUri = oidcAccountSecurityRedirectUrl(window.location.origin);
      await manager.signinRedirect({
        redirect_uri: redirectUri,
        state: "/account/security",
        extraQueryParams: { kc_action: action },
      });
    } catch {
      setErrorKey("login.oidcRedirectFailed");
      setPending(null);
    }
  }

  const statusKey =
    status === "success"
      ? "account.idpActionSuccess"
      : status === "cancelled"
        ? "account.idpActionCancelled"
        : status === "error"
          ? "account.idpActionError"
          : null;

  return (
    <div className="stack-rows gap-4">
      {busy ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner className="spinner spinner-sm" />
          {t(locale, "account.idpActionCompleting")}
        </p>
      ) : null}
      {statusKey ? (
        <LoginAlert>
          <p>{t(locale, statusKey)}</p>
        </LoginAlert>
      ) : null}
      {errorKey ? (
        <LoginAlert>
          <p>{t(locale, errorKey)}</p>
        </LoginAlert>
      ) : null}
      <p className="text-sm text-muted">{t(locale, "account.idpSecurityLead")}</p>
      <ul className="stack-rows gap-2">
        <li>
          <Button
            type="button"
            variant="ghost"
            layout="full"
            loading={pending === "UPDATE_PASSWORD"}
            disabled={Boolean(pending) || busy}
            onClick={() => void startAction("UPDATE_PASSWORD")}
          >
            {t(locale, "account.changePasswordIdp")}
          </Button>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            layout="full"
            loading={pending === "UPDATE_PROFILE"}
            disabled={Boolean(pending) || busy}
            onClick={() => void startAction("UPDATE_PROFILE")}
          >
            {t(locale, "account.updateProfileIdp")}
          </Button>
          <p className="mt-1 text-xs text-muted">{t(locale, "account.updateProfileIdpHint")}</p>
        </li>
        <li>
          <Button
            type="button"
            variant="ghost"
            layout="full"
            loading={pending === "CONFIGURE_TOTP"}
            disabled={Boolean(pending) || busy}
            onClick={() => void startAction("CONFIGURE_TOTP")}
          >
            {t(locale, "account.configureTotpIdp")}
          </Button>
        </li>
      </ul>
      <p className="text-xs text-muted">{t(locale, "account.idpRedirectNote")}</p>
    </div>
  );
}