import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import {
  ACTION_FORBIDDEN,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { canAccessAdminPortal } from "@/lib/auth/permissions";
import { withAccessToken } from "@/lib/dal";
import { rethrowIfNext, toQueryFailure } from "@/lib/query";
import type { ApiErrorMeta } from "@/lib/validation/api-errors";
import { apiErrorState } from "@/lib/validation/api-errors";

export type ActionState = {
  error?: string;
  errorKey?: string;
  errorCode?: string;
  errorMeta?: ApiErrorMeta;
  errorDetails?: string[];
  correlationId?: string;
  traceId?: string;
  ok?: boolean;
  okKey?: string;
  okVars?: Record<string, string | number>;
  /** One-time secret (device key / temporary password). Shown once; never logged. */
  reveal?: string;
  /** ISO expiry for `reveal` when the gateway returns temporaryPasswordExpiresAt. */
  revealExpiresAt?: string;
  /** When `temporaryPassword`, MutationReveal shows copy-once password guidance. */
  revealKind?: "temporaryPassword";
  /** Optional link after register (e.g. open new printer detail). */
  detailHref?: string;
  /** i18n key for detailHref button (defaults to ops.openRegisteredDevice). */
  detailLabelKey?: string;
};

export type MutationAuthorize = (user: AuthUser) => boolean;

export type MutationOptions = {
  layout?: boolean;
  okKey?: string;
  okVars?: Record<string, string | number>;
  authorize: MutationAuthorize;
};

async function authorizeMutation(authorize: MutationAuthorize): Promise<ActionState | null> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  if (!canAccessAdminPortal(auth) || !authorize(auth)) return ACTION_FORBIDDEN;
  return null;
}

export async function denyUnauthorizedMutation(
  authorize: MutationAuthorize,
): Promise<ActionState | null> {
  return authorizeMutation(authorize);
}

export function mutationError(error: unknown): ActionState {
  rethrowIfNext(error);
  if (error instanceof ApiError) {
    return apiErrorState(error);
  }
  return { error: toQueryFailure(error).message };
}

export async function runMutation(
  path: string | string[],
  fn: (token: string) => Promise<unknown>,
  options: MutationOptions,
): Promise<ActionState> {
  const denied = await authorizeMutation(options.authorize);
  if (denied) return denied;
  try {
    await withAccessToken(fn, { persist: true });
    for (const item of Array.isArray(path) ? path : [path]) {
      revalidatePath(item);
    }
    if (options?.layout) revalidatePath("/", "layout");
    return {
      ok: true,
      okKey: options?.okKey,
      okVars: options?.okVars,
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function runRedirect(
  fn: (token: string) => Promise<string>,
  authorize: MutationAuthorize,
): Promise<ActionState> {
  const denied = await authorizeMutation(authorize);
  if (denied) return denied;
  try {
    redirect(await withAccessToken(fn, { persist: true }));
  } catch (error) {
    return mutationError(error);
  }
}
