import { safeRedirectPath } from "@/lib/auth/access-token";
import { isLocalLoginEnabled, isOidcPrimary } from "@/lib/auth/mode";
import { sanitizeLoginErrorDetail } from "@/lib/auth/session-refresh-policy";

export type LoginSearchParams = {
  next?: string;
  reset?: string;
  signed_out?: string;
  error?: string;
  error_description?: string;
};

export type LoginPageModel = {
  nextPath: string;
  skipOidcResume: boolean;
  oidcPrimary: boolean;
  localLoginEnabled: boolean;
  alerts: {
    signInRejected: boolean;
    accountInactive: boolean;
    oidcConfigError: boolean;
    errorDescription?: string;
  };
};

export function resolveLoginPageModel(
  searchParams: LoginSearchParams,
): LoginPageModel {
  const {
    next,
    reset,
    signed_out: signedOut,
    error,
    error_description: errorDescriptionRaw,
  } = searchParams;

  const signInRejected = error === "sign_in_rejected";
  const accountInactive = error === "account_inactive";
  const oidcConfigError =
    error === "invalid_redirect_uri" || error === "invalid_request";
  const actionable = signInRejected || accountInactive || oidcConfigError;

  return {
    nextPath: safeRedirectPath(next),
    skipOidcResume: reset === "1" || signedOut === "1",
    oidcPrimary: isOidcPrimary(),
    localLoginEnabled: isLocalLoginEnabled(),
    alerts: {
      signInRejected,
      accountInactive,
      oidcConfigError,
      errorDescription: actionable
        ? sanitizeLoginErrorDetail(errorDescriptionRaw)
        : undefined,
    },
  };
}
