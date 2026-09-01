"use server";

import {
  activateUidPolicy,
  approveUidPolicy,
  createUidPolicy,
  generateUidBatch,
  previewUidPolicy,
  retireUidPolicy,
  submitUidPolicy,
  validateUidPolicy,
  type CreateUidPolicyInput,
} from "@/lib/api/uid";
import {
  mutationError,
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { withAccessToken } from "@/lib/dal";
import { revalidatePath } from "next/cache";
import type { UidComponent } from "@/lib/api/types";

export async function createUidPolicyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let components: UidComponent[] = [];
  try {
    components = JSON.parse(String(formData.get("componentsJson") ?? "[]"));
  } catch {
    return { errorKey: "uid.invalidJson" };
  }
  const input: CreateUidPolicyInput = {
    code: String(formData.get("code") ?? "").trim(),
    nameEn: String(formData.get("nameEn") ?? "").trim(),
    nameAm: String(formData.get("nameAm") ?? "").trim(),
    template: String(formData.get("template") ?? "").trim(),
    components,
    organizationId: String(formData.get("organizationId") ?? "") || undefined,
    productId: String(formData.get("productId") ?? "") || undefined,
    markingTypeId: String(formData.get("markingTypeId") ?? "") || undefined,
    validationRegex: String(formData.get("validationRegex") ?? "") || undefined,
    minLength: formData.get("minLength")
      ? Number(formData.get("minLength"))
      : undefined,
    maxLength: formData.get("maxLength")
      ? Number(formData.get("maxLength"))
      : undefined,
    priority: formData.get("priority")
      ? Number(formData.get("priority"))
      : undefined,
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/uid-policies", (token) => createUidPolicy(token, input));
  }
  return runRedirect(async (token) => {
    const policy = await createUidPolicy(token, input);
    revalidatePath("/uid-policies");
    return `/uid-policies/${policy.id}`;
  });
}

export async function validateUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  try {
    const result = await withAccessToken(
      (token) => validateUidPolicy(token, id),
      { persist: true },
    );
    revalidatePath(`/uid-policies/${id}`);
    revalidatePath("/uid-policies");
    if (result.valid === false) {
      const errors = Array.isArray(result.errors)
        ? result.errors
            .map((item) => (typeof item === "string" ? item : item.message ?? ""))
            .filter(Boolean)
            .join("; ")
        : "";
      return { error: errors || undefined, errorKey: "uid.validationFailed" };
    }
    return { ok: true, okKey: "uid.validationPassed" };
  } catch (error) {
    return mutationError(error);
  }
}

export async function submitUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    submitUidPolicy(token, id),
  );
}

export async function approveUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    approveUidPolicy(token, id),
  );
}

export async function activateUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    activateUidPolicy(token, id),
  );
}

export async function retireUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    retireUidPolicy(token, id),
  );
}

export async function previewUidAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { preview?: unknown }> {
  try {
    const preview = await withAccessToken(
      (token) =>
        previewUidPolicy(token, id, {
          organizationCode: String(formData.get("organizationCode") ?? ""),
          productCode: String(formData.get("productCode") ?? ""),
          facilityCode: String(formData.get("facilityCode") ?? ""),
          markingTypeCode: String(formData.get("markingTypeCode") ?? ""),
          count: formData.get("count") ? Number(formData.get("count")) : 3,
        }),
      { persist: true },
    );
    return { ok: true, preview };
  } catch (error) {
    return mutationError(error);
  }
}

export async function generateUidBatchAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runRedirect(async (token) => {
    const batch = await generateUidBatch(token, {
      stampBatchId: String(formData.get("stampBatchId") ?? ""),
      serializationRuleId:
        String(formData.get("serializationRuleId") ?? "") || undefined,
      quantity: formData.get("quantity")
        ? Number(formData.get("quantity"))
        : undefined,
    });
    revalidatePath("/uid-batches");
    revalidatePath("/uid-policies");
    revalidatePath("/stamps");
    revalidatePath("/inventory");
    revalidatePath("/production");
    revalidatePath("/", "layout");
    return `/uid-batches/${batch.id}`;
  });
}
