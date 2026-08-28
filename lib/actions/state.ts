import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Organization } from "@/lib/api/types";
import { resolveOrganization, withAccessToken } from "@/lib/dal";
import { rethrowIfNext, toQueryFailure } from "@/lib/query";

export type ActionState = {
  error?: string;
  errorKey?: string;
  ok?: boolean;
};

export function mutationError(error: unknown): ActionState {
  rethrowIfNext(error);
  return { error: toQueryFailure(error).message };
}

export async function runMutation(
  path: string | string[],
  fn: (token: string) => Promise<unknown>,
  options?: { layout?: boolean },
): Promise<ActionState> {
  try {
    await withAccessToken(fn, { persist: true });
    for (const item of Array.isArray(path) ? path : [path]) {
      revalidatePath(item);
    }
    if (options?.layout) revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return mutationError(error);
  }
}

export async function runRedirect(
  fn: (token: string) => Promise<string>,
): Promise<ActionState> {
  try {
    redirect(await withAccessToken(fn, { persist: true }));
  } catch (error) {
    return mutationError(error);
  }
}

export async function runOrgMutation(
  path: string | string[],
  fn: (token: string, organization: Organization) => Promise<unknown>,
  options?: { layout?: boolean },
): Promise<ActionState> {
  const { organization } = await resolveOrganization();
  if (!organization) return { errorKey: "app.selectOrgToContinue" };
  return runMutation(path, (token) => fn(token, organization), options);
}

export async function runOrgRedirect(
  fn: (token: string, organization: Organization) => Promise<string>,
): Promise<ActionState> {
  const { organization } = await resolveOrganization();
  if (!organization) return { errorKey: "app.selectOrgToContinue" };
  return runRedirect((token) => fn(token, organization));
}
