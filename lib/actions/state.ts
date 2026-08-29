import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withAccessToken } from "@/lib/dal";
import { rethrowIfNext, toQueryFailure } from "@/lib/query";

export type ActionState = {
  error?: string;
  errorKey?: string;
  ok?: boolean;
  okKey?: string;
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
