"use server";

import { redirect } from "next/navigation";
import { login, loginWithMfa, logout } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { createOrganization } from "@/lib/api/organizations";
import type { OrganizationType } from "@/lib/api/types";
import { mutationError, type ActionState } from "@/lib/actions/state";
import { rethrowIfNext } from "@/lib/query";
import { normalizeTokens, getSession, withAccessToken } from "@/lib/dal";
import { clearSession, storeTokens } from "@/lib/session";

export type AuthState = {
  error?: string;
  errorKey?: string;
  mfaRequired?: boolean;
  mfaToken?: string;
};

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
    if (error instanceof ApiError) return { error: error.message };
    return { errorKey: "login.failed" };
  }
  if (result.mfaRequired && result.mfaToken) {
    return { mfaRequired: true, mfaToken: result.mfaToken };
  }
  const tokens = normalizeTokens(result.tokens ?? result);
  if (!tokens) return { errorKey: "login.noTokens" };
  await storeTokens(tokens);
  redirect("/");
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
        ? { error: error.message }
        : { errorKey: "login.mfaFailed" }),
      mfaRequired: true,
      mfaToken,
    };
  }
  const tokens = normalizeTokens(result.tokens ?? result);
  if (!tokens) return { errorKey: "login.mfaNoTokens" };
  await storeTokens(tokens);
  redirect("/");
}

export async function logoutAction() {
  const session = await getSession();
  if (session) {
    try {
      await logout(session.token);
    } catch {
      /* still clear local cookies */
    }
  }
  await clearSession();
  redirect("/login");
}

export async function createOrganizationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await withAccessToken(async (token) => {
      await createOrganization(token, {
        organizationType: String(
          formData.get("organizationType"),
        ) as OrganizationType,
        legalNameEn: String(formData.get("legalNameEn") ?? "").trim(),
        legalNameAm: String(formData.get("legalNameAm") ?? "").trim(),
        tin: String(formData.get("tin") ?? "").trim(),
        tradeNameEn: String(formData.get("tradeNameEn") ?? "") || undefined,
        tradeNameAm: String(formData.get("tradeNameAm") ?? "") || undefined,
        registrationNumber:
          String(formData.get("registrationNumber") ?? "") || undefined,
        website: String(formData.get("website") ?? "") || undefined,
        contactEmail: String(formData.get("contactEmail") ?? "") || undefined,
        contactPhone: String(formData.get("contactPhone") ?? "") || undefined,
        regionId: String(formData.get("regionId") ?? "") || undefined,
        zoneId: String(formData.get("zoneId") ?? "") || undefined,
        woredaId: String(formData.get("woredaId") ?? "") || undefined,
        kebeleId: String(formData.get("kebeleId") ?? "") || undefined,
      });
    }, { persist: true });
  } catch (error) {
    return mutationError(error);
  }
  redirect("/organizations");
}
