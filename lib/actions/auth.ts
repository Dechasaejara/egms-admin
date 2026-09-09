"use server";

import { redirect } from "next/navigation";
import { login, loginWithMfa, logout } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { safeRedirectPath } from "@/lib/auth-refresh";
import { normalizeLoginTokens } from "@/lib/auth-tokens";
import { getAccessTokenForLogout, getSession } from "@/lib/dal";
import { rethrowIfNext } from "@/lib/query";
import { apiErrorState } from "@/lib/validation/api-errors";
import { clearSession, storeTokens } from "@/lib/session";

export type AuthState = {
  error?: string;
  errorKey?: string;
  mfaRequired?: boolean;
  mfaToken?: string;
};

function redirectAfterLogin(formData: FormData): never {
  redirect(safeRedirectPath(String(formData.get("next") ?? "")));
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
    if (error instanceof ApiError) return apiErrorState(error);
    return { errorKey: "login.failed" };
  }
  if (result.mfaRequired && result.mfaToken) {
    return { mfaRequired: true, mfaToken: result.mfaToken };
  }
  const tokens = normalizeLoginTokens(result.tokens ?? result);
  if (!tokens) return { errorKey: "login.noTokens" };
  await storeTokens(tokens);
  redirectAfterLogin(formData);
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
  await storeTokens(tokens);
  redirectAfterLogin(formData);
}

export async function logoutAction() {
  const session = await getSession();
  const token = session?.token ?? (await getAccessTokenForLogout());
  if (token) {
    try {
      await logout(token);
    } catch {
      /* still clear local cookies */
    }
  }
  await clearSession();
  redirect("/login");
}
