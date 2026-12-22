"use server";

import { canApproveUid, canCreateUid, canReadUid } from "@/lib/auth/permissions";
import { randomUUID } from "crypto";
import {
  activateUidPolicy,
  approveUidPolicy,
  createUidPolicy,
  generateUidBatch,
  getUidBatch,
  previewUidPolicy,
  retryUidBatch,
  retireUidPolicy,
  submitUidPolicy,
  validateUidPolicy,
  type CreateUidPolicyInput,
} from "@/lib/api/uid";
import {
  denyUnauthorizedMutation,
  mutationError,
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { withAccessToken } from "@/lib/dal";
import {
  collectUidPolicyValidationIssues,
  formatUidPolicyValidationIssue,
} from "@/lib/validation/uid-policy";
import { readStampBatchIssueState } from "@/lib/api/stamps";
import {
  resolveUidBatchId,
  stampBatchIssueAdvanced,
  type StampBatchIssueState,
} from "@/lib/uid-batch";
import { stampBatchPath, stampJobPath } from "@/lib/stamp-nav";
import { revalidateStampHierarchy } from "@/features/stamps/lib/stamp-revalidate";
import { getLocale } from "@/lib/i18n/server";
import { rethrowIfNext } from "@/lib/query";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  optionalNumberField,
  optionalTextField,
  parseUidComponentsField,
  requireAll,
  requirePositiveNumber,
  requireTextValue,
  textField,
  validateMinMaxLength,
  validationDetails,
} from "@/lib/validation/form-data";

export async function createUidPolicyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "nameEn", errorKey: "validation.requiredNameEn" },
    { name: "nameAm", errorKey: "validation.requiredNameAm" },
    { name: "template", errorKey: "validation.requiredTemplate" },
  ]);
  if (required) return required;

  const lengthError = validateMinMaxLength(formData);
  if (lengthError) return lengthError;

  const componentsResult = parseUidComponentsField(formData);
  if (!("success" in componentsResult)) {
    return componentsResult;
  }

  const input: CreateUidPolicyInput = {
    code: textField(formData, "code"),
    nameEn: textField(formData, "nameEn"),
    nameAm: textField(formData, "nameAm"),
    template: textField(formData, "template"),
    components: componentsResult.value,
    organizationId: optionalTextField(formData, "organizationId"),
    productId: optionalTextField(formData, "productId"),
    markingTypeId: optionalTextField(formData, "markingTypeId"),
    validationRegex: optionalTextField(formData, "validationRegex"),
    minLength: optionalNumberField(formData, "minLength"),
    maxLength: optionalNumberField(formData, "maxLength"),
    priority: optionalNumberField(formData, "priority"),
  };

  const locale = await getLocale();
  const ruleIssues = collectUidPolicyValidationIssues(input);
  if (ruleIssues.length) {
    return validationDetails(
      ruleIssues.map((issue) => formatUidPolicyValidationIssue(issue, locale)),
    );
  }

  if (formData.get("_modal") === "1") {
    return runMutation(
      "/uid-policies",
      (token) => createUidPolicy(token, input),
      { authorize: canCreateUid, layout: true, okKey: "toast.uidPolicyCreated" });
  }
  return runRedirect(async (token) => {
    const policy = await createUidPolicy(token, input);
    revalidatePath("/uid-policies");
    return `/uid-policies/${policy.id}`;
  }, canCreateUid);
}

export async function validateUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const denied = await denyUnauthorizedMutation(canCreateUid);
  if (denied) return denied;
  try {
    const result = await withAccessToken(
      (token) => validateUidPolicy(token, id),
      { persist: true },
    );
    revalidatePath(`/uid-policies/${id}`);
    revalidatePath("/uid-policies");
    if (result.valid === false) {
      const errorDetails = Array.isArray(result.errors)
        ? result.errors
            .map((item) => (typeof item === "string" ? item : item.message ?? ""))
            .filter(Boolean)
        : [];
      return {
        errorKey: "uid.validationFailed",
        errorDetails: errorDetails.length ? errorDetails : undefined,
      };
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
  { authorize: canCreateUid, okKey: "toast.uidPolicyUpdated" });
}

export async function approveUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    approveUidPolicy(token, id),
  { authorize: canApproveUid, okKey: "toast.uidPolicyApproved" });
}

export async function activateUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    activateUidPolicy(token, id),
  { authorize: canApproveUid, okKey: "toast.uidPolicyUpdated" });
}

export async function retireUidAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation([`/uid-policies/${id}`, "/uid-policies"], (token) =>
    retireUidPolicy(token, id),
  { authorize: canApproveUid, okKey: "toast.uidPolicyArchived" });
}

export async function previewUidAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { preview?: unknown }> {
  const required = requireAll(formData, [
    { name: "organizationCode", errorKey: "uid.orgCode" },
    { name: "productCode", errorKey: "uid.productCode" },
    { name: "facilityCode", errorKey: "uid.facilityCode" },
    { name: "markingTypeCode", errorKey: "uid.markingCode" },
  ]);
  if (required) return required;

  const denied = await denyUnauthorizedMutation(canReadUid);
  if (denied) return denied;

  try {
    const preview = await withAccessToken(
      (token) =>
        previewUidPolicy(token, id, {
          organizationCode: textField(formData, "organizationCode"),
          productCode: textField(formData, "productCode"),
          facilityCode: textField(formData, "facilityCode"),
          markingTypeCode: textField(formData, "markingTypeCode"),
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
  const denied = await denyUnauthorizedMutation(canCreateUid);
  if (denied) return denied;
  const stampBatchId = requireTextValue(formData, "stampBatchId", "validation.requiredBatch");
  if (typeof stampBatchId !== "string") return stampBatchId;

  const rawQuantity = String(formData.get("quantity") ?? "").trim();
  let quantity: number | "max" | undefined;
  if (!rawQuantity || rawQuantity === "max") {
    quantity = "max";
  } else {
    const parsed = requirePositiveNumber(formData, "quantity", "common.quantity");
    if (typeof parsed !== "number") return parsed;
    quantity = parsed;
  }

  const returnPath = optionalTextField(formData, "returnPath");

  const idempotencyKey = randomUUID();
  const run = (token: string) =>
    generateUidBatch(
      token,
      {
        stampBatchId,
        serializationRuleId: optionalTextField(formData, "serializationRuleId"),
        quantity,
      },
      idempotencyKey,
    );

  let before: StampBatchIssueState | null = null;
  try {
    before = await withAccessToken((token) => readStampBatchIssueState(token, stampBatchId));
  } catch (error) {
    rethrowIfNext(error);
  }

  try {
    const result = await withAccessToken(run, { persist: true });
    const jobId = resolveUidBatchId(result);
    revalidateGeneratedUids(stampBatchId, returnPath, jobId);
    if (returnPath) return { ok: true, okKey: "uid.generateComplete" };
    redirect(jobId ? stampJobPath(jobId) : stampBatchPath(stampBatchId));
  } catch (error) {
    rethrowIfNext(error);
    let after: StampBatchIssueState | null = null;
    try {
      after = await withAccessToken((token) => readStampBatchIssueState(token, stampBatchId));
    } catch (readError) {
      rethrowIfNext(readError);
    }
    revalidateGeneratedUids(stampBatchId, returnPath);
    if (stampBatchIssueAdvanced(before, after)) {
      if (returnPath) return { ok: true, okKey: "uid.generateComplete" };
      redirect(stampBatchPath(stampBatchId));
    }
    return mutationError(error);
  }
}

function revalidateGeneratedUids(
  stampBatchId: string,
  returnPath: string | undefined,
  jobId?: string,
) {
  revalidateStampHierarchy({ batchId: stampBatchId, jobId });
  if (returnPath?.startsWith("/") && !returnPath.startsWith("//")) {
    revalidatePath(returnPath);
  }
}

export async function retryUidBatchAction(
  uidBatchId: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canCreateUid);
  if (denied) return denied;
  try {
    const raw = await withAccessToken((token) => retryUidBatch(token, uidBatchId), {
      persist: true,
    });
    const batch = await withAccessToken((token) => getUidBatch(token, uidBatchId));
    if (batch.stampBatchId) {
      revalidateGeneratedUids(batch.stampBatchId, undefined, uidBatchId);
      revalidatePath(`/stamps/batches/${batch.stampBatchId}`);
    }
    revalidatePath(`/stamps/jobs/${uidBatchId}`);
    const nextId = resolveUidBatchId(raw) ?? uidBatchId;
    return { ok: true, okKey: "uid.retrySubmitted", detailHref: stampJobPath(nextId) };
  } catch (error) {
    return mutationError(error);
  }
}
