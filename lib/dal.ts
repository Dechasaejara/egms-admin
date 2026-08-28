import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfile, refreshTokens } from "@/lib/api/auth";
import { getOrganization, listOrganizations } from "@/lib/api/organizations";
import { ApiError } from "@/lib/api/client";
import type { AuthUser, Organization } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { normalizeTokens } from "@/lib/auth-tokens";
import {
  ALL_ORGS_VALUE,
  getAccessToken,
  getRefreshToken,
  getSelectedOrganizationId,
  storeTokens,
} from "@/lib/session";

export type Session = {
  token: string;
  user: AuthUser;
};

export type AccessOptions = {
  persist?: boolean;
};

async function refreshAccessToken(persist: boolean): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  try {
    const tokens = normalizeTokens(await refreshTokens(refreshToken));
    if (!tokens) return null;
    if (persist) await storeTokens(tokens);
    return tokens.accessToken;
  } catch {
    return null;
  }
}

export async function withAccessToken<T>(
  fn: (token: string) => Promise<T>,
  options: AccessOptions = {},
): Promise<T> {
  const persist = options.persist ?? false;
  let token = await getAccessToken();
  if (!token && persist) token = (await refreshAccessToken(true)) ?? undefined;
  if (!token) redirect("/login");
  try {
    return await fn(token);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized && persist) {
      token = (await refreshAccessToken(true)) ?? undefined;
      if (!token) redirect("/login?reset=1");
      return await fn(token);
    }
    throw error;
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const user = await getProfile(token);
    return user ? { token, user } : null;
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) return null;
    throw error;
  }
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  redirect((await getAccessToken()) ? "/login?reset=1" : "/login");
}

export async function requireAdminPage() {
  const session = await requireSession();
  return { session, allowed: hasAdminSystem(session.user) };
}

export type OrganizationScope = {
  session: Session;
  organization: Organization | null;
  allSelected: boolean;
};

export const resolveOrganization = cache(
  async (): Promise<OrganizationScope> => {
    const session = await requireSession();
    const { token, user } = session;
    const selected = await getSelectedOrganizationId();

    if (selected === ALL_ORGS_VALUE) {
      return { session, organization: null, allSelected: true };
    }

    const candidate =
      selected ??
      user.organizationId ??
      user.organizations?.[0]?.organizationId ??
      user.organizations?.[0]?.id;

    if (candidate) {
      try {
        const organization = await getOrganization(token, candidate);
        if (organization) {
          return { session, organization, allSelected: false };
        }
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) throw error;
      }
    }

    try {
      const organizations = await listOrganizations(token);
      return {
        session,
        organization: organizations[0] ?? null,
        allSelected: false,
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return { session, organization: null, allSelected: false };
      }
      throw error;
    }
  },
);

export async function requireOrganization() {
  const { session, organization } = await resolveOrganization();
  if (!organization) redirect("/onboarding");
  return { session, organization };
}

export async function requireOrganizationPage() {
  const { session, organization, allSelected } = await resolveOrganization();
  if (organization) {
    return { ok: true as const, session, organization };
  }
  if (allSelected) {
    return { ok: false as const, session };
  }
  redirect("/onboarding");
}

export const getWorkspace = cache(async () => {
  const resolved = await resolveOrganization();
  try {
    const organizations = await withAccessToken((token) =>
      listOrganizations(token),
    );
    return { ...resolved, organizations };
  } catch {
    return {
      ...resolved,
      organizations: resolved.organization ? [resolved.organization] : [],
    };
  }
});

export { normalizeTokens };
