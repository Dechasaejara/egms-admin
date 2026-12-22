"use server";

import { redirect } from "next/navigation";
import { changePassword, login, loginWithMfa, logout } from "@/features/auth/api";
import { getLoginUserProfile } from "@/lib/auth/session-profile";
import { ApiError } from "@/lib/api/client";
import { canAccessAdminPortal } from "@/lib/auth/permissions";
import { safeRedirectPath } from "@/lib/auth/access-token";
import { normalizeLoginTokens } from "@/lib/auth-tokens";
import { getAccessTokenForLogout, getSession } from "@/lib/dal";
import { rethrowIfNext } from "@/lib/query";
import { isPermanentAuthRejection } from "@/lib/auth/permanent-auth-rejection";
import {
  isSignInCheckConflict,
  isTransientSessionProfileError,
} from "@/lib/auth/sign-in-check-conflict";
import { apiErrorState } from "@/lib/validation/api-errors";
import { assertEgmsBearerToken } from "@/lib/auth/oidc-access-token";
import { rememberStickyProfile } from "@/lib/auth/sticky-profile";
import {
  clearSession,
  getAccessToken,
  getAuthProvider,
  getRefreshToken,
  storeTokens,
} from "@/lib/session";

export type AuthState = {
  error?: string;
  errorKey?: string;
  mfaRequired?: boolean;
  mfaToken?: string;
  /** Client performs full navigation — avoids RSC soft-nav before cookies settle. */
  navigateTo?: string;
};

function loginNavigationTarget(formData: FormData) {
  return safeRedirectPath(String(formData.get("next") ?? ""));
}

async function ensureAdminPortalUser(accessToken: string) {
  const user = await getLoginUserProfile(accessToken);
  if (!canAccessAdminPortal(user)) {
    await clearSession();
    return false;
  }
  return true;
}

function gatewayLoginErrorState(error: unknown): AuthState {
  if (isPermanentAuthRejection(error)) {
    return { errorKey: "login.accountInactive" };
  }
  if (error instanceof ApiError) {
    return apiErrorState(error);
  }
  return { errorKey: "login.failed" };
}

/** Profile check during OIDC cookie sync — do not wipe httpOnly session on blips. */
function isBenignSessionProfileError(error: unknown) {
  return isTransientSessionProfileError(error);
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!identifier || !password) {
    return { errorKey: "login.missingCredentials" };
  }
  let result;
  try {
    result = await login({
      identifier,
      password,
      deviceName: "EGMS Admin",
    });
  } catch (error) {
    rethrowIfNext(error);
    if (error instanceof ApiError) {
      if (error.message.includes("Local authentication is disabled")) {
        return { errorKey: "login.localAuthDisabled" };
      }
      return apiErrorState(error);
    }
    return { errorKey: "login.failed" };
  }
  if (result.mfaRequired && result.mfaToken) {
    return { mfaRequired: true, mfaToken: result.mfaToken };
  }
  const tokens = normalizeLoginTokens(result.tokens ?? result);
  if (!tokens) return { errorKey: "login.noTokens" };
  if (result.user && !canAccessAdminPortal(result.user)) {
    return { errorKey: "login.signInRejected" };
  }
  await storeTokens(tokens, "local");
  try {
    const portalUser = result.user;
    if (portalUser && canAccessAdminPortal(portalUser)) {
      rememberStickyProfile(tokens.accessToken, portalUser);
    } else if (!(await ensureAdminPortalUser(tokens.accessToken))) {
      return { errorKey: "login.signInRejected" };
    }
  } catch (error) {
    rethrowIfNext(error);
    if (isSignInCheckConflict(error)) {
      return { navigateTo: loginNavigationTarget(formData) };
    }
    await clearSession();
    return gatewayLoginErrorState(error);
  }
  return { navigateTo: loginNavigationTarget(formData) };
}

export async function mfaAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const mfaToken = String(formData.get("mfaToken") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  if (!mfaToken || !code) {
    return { errorKey: "login.mfaMissing", mfaRequired: true, mfaToken };
  }
  let result;
  try {
    result = await loginWithMfa({ mfaToken, code });
  } catch (error) {
    rethrowIfNext(error);
    return {
      ...(error instanceof ApiError
        ? apiErrorState(error)
        : { errorKey: "login.mfaFailed" }),
      mfaRequired: true,
      mfaToken,
    };
  }
  const tokens = normalizeLoginTokens(result.tokens ?? result);
  if (!tokens) return { errorKey: "login.mfaNoTokens" };
  await storeTokens(tokens, "local");
  try {
    const portalUser = result.user;
    if (portalUser && canAccessAdminPortal(portalUser)) {
      rememberStickyProfile(tokens.accessToken, portalUser);
    } else if (!(await ensureAdminPortalUser(tokens.accessToken))) {
      return { errorKey: "login.signInRejected" };
    }
  } catch (error) {
    rethrowIfNext(error);
    if (isSignInCheckConflict(error)) {
      return { navigateTo: loginNavigationTarget(formData) };
    }
    await clearSession();
    return gatewayLoginErrorState(error);
  }
  return { navigateTo: loginNavigationTarget(formData) };
}

export async function changePasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!currentPassword || !newPassword) {
    return { errorKey: "login.changePasswordMissing" };
  }
  if (newPassword !== confirmPassword) {
    return { errorKey: "login.changePasswordMismatch" };
  }
  const token = await getAccessTokenForLogout();
  if (!token) return { errorKey: "login.sessionExpired" };
  try {
    await changePassword(token, { currentPassword, newPassword });
  } catch (error) {
    rethrowIfNext(error);
    if (error instanceof ApiError) return apiErrorState(error);
    return { errorKey: "login.changePasswordFailed" };
  }
  return { navigateTo: "/" };
}

export async function storeOidcSessionAction(input: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  nextPath?: string;
}): Promise<{ nextPath?: string; errorKey?: string }> {
  try {
    assertEgmsBearerToken(input.accessToken);
  } catch (error) {
    if (error instanceof Error && error.message === "ID_TOKEN_NOT_ALLOWED") {
      return { errorKey: "login.oidcIdTokenRejected" };
    }
    if (error instanceof Error && error.message === "INVALID_EGMS_ACCESS_TOKEN") {
      return { errorKey: "login.oidcInvalidAccessToken" };
    }
    return { errorKey: "login.oidcNoAccessToken" };
  }
  const tokens = {
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
    expiresIn: input.expiresIn,
    tokenType: "Bearer",
  };
  await storeTokens(tokens, "oidc");
  try {
    if (!(await ensureAdminPortalUser(tokens.accessToken))) {
      return { errorKey: "login.signInRejected" };
    }
  } catch (error) {
    rethrowIfNext(error);
    if (isSignInCheckConflict(error)) {
      return { nextPath: safeRedirectPath(input.nextPath) };
    }
    if (isBenignSessionProfileError(error)) {
      return { errorKey: "login.gatewayUnreachable" };
    }
    await clearSession();
    return gatewayLoginErrorState(error);
  }
  return { nextPath: safeRedirectPath(input.nextPath) };
}

/** Silent renew iframe — update httpOnly cookies after Keycloak refresh (auth.md). */
export async function syncOidcSessionAction(input: {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}): Promise<{ ok: boolean; errorKey?: string }> {
  try {
    assertEgmsBearerToken(input.accessToken);
  } catch (error) {
    if (error instanceof Error && error.message === "ID_TOKEN_NOT_ALLOWED") {
      return { ok: false, errorKey: "login.oidcIdTokenRejected" };
    }
    if (error instanceof Error && error.message === "INVALID_EGMS_ACCESS_TOKEN") {
      return { ok: false, errorKey: "login.oidcInvalidAccessToken" };
    }
    return { ok: false, errorKey: "login.oidcNoAccessToken" };
  }
  const [currentAccess, currentRefresh, provider] = await Promise.all([
    getAccessToken(),
    getRefreshToken(),
    getAuthProvider(),
  ]);
  /** Never wipe an existing refresh cookie when the client omits refresh_token. */
  const nextRefresh = input.refreshToken?.trim() || currentRefresh || "";
  if (
    provider === "oidc" &&
    currentAccess === input.accessToken &&
    (!input.refreshToken?.trim() || currentRefresh === input.refreshToken.trim())
  ) {
    return { ok: true };
  }
  await storeTokens(
    {
      accessToken: input.accessToken,
      refreshToken: nextRefresh,
      expiresIn: input.expiresIn,
      tokenType: "Bearer",
    },
    "oidc",
  );
  /**
   * Cookie mirror only — do not re-run portal profile gates or clearSession here.
   * Layout `requireAdminPortalSession` owns access; sync blips must not log the user out.
   */
  return { ok: true };
}

/** Call EGMS logout before clearing cookies so audit + Keycloak session revoke run (FRONTEND_AUTH.md). */
export async function prepareLogoutAction(): Promise<{ oidc: boolean }> {
  const [provider, token] = await Promise.all([
    getAuthProvider(),
    getAccessTokenForLogout(),
  ]);
  if (token) {
    try {
      await logout(token);
    } catch {
      /* still clear local cookies */
    }
  }
  await clearSession();
  return { oidc: provider === "oidc" };
}

export async function logoutAction() {
  await prepareLogoutAction();
  redirect("/login?signed_out=1");
}
