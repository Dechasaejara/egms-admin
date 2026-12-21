"use server";

import { canCreateProductionRun, canUpdateProductionRun } from "@/lib/auth/permissions";
import {
  cancelProductionRun,
  completeProductionRun,
  createProductionRun,
  pauseProductionRun,
  resumeProductionRun,
  startProductionRun,
  updateProductionRun,
} from "@/lib/api/production-runs";
import {
  assertProductionRunCreate,
  assertProductionRunUpdate,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import {
  optionalTextField,
  requireAll,
  requirePositiveNumber,
  textField,
} from "@/lib/validation/form-data";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

async function gateProductionRunCreate(): Promise<ActionState | null> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  return assertProductionRunCreate(auth);
}

async function gateProductionRunUpdate(): Promise<ActionState | null> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  return assertProductionRunUpdate(auth);
}

function runPaths(facilityId: string, lineId: string, runId?: string) {
  const paths = [
    `/facilities/${facilityId}`,
    `/facilities/${facilityId}/production-lines/${lineId}`,
  ];
  if (runId) {
    paths.push(`/facilities/${facilityId}/production-lines/${lineId}/runs/${runId}`);
  }
  return paths;
}

export async function createProductionRunAction(
  facilityId: string,
  lineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionRunCreate();
  if (denied) return denied;
  const required = requireAll(formData, [
    { name: "productId", errorKey: "common.selectProduct" },
  ]);
  if (required) return required;

  const plannedQuantity = requirePositiveNumber(
    formData,
    "plannedQuantity",
    "productionRuns.plannedQuantity",
  );
  if (typeof plannedQuantity !== "number") return plannedQuantity;

  const input = {
    productId: textField(formData, "productId"),
    plannedQuantity,
  };

  if (formData.get("_modal") === "1") {
    return runMutation(runPaths(facilityId, lineId), (token) =>
      createProductionRun(token, lineId, input),
    { authorize: canCreateProductionRun, okKey: "toast.productionRunCreated" });
  }

  return runRedirect(async (token) => {
    const run = await createProductionRun(token, lineId, input);
    return `/facilities/${facilityId}/production-lines/${lineId}/runs/${run.id}`;
  }, canCreateProductionRun);
}

export async function updateProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  const plannedQuantity = requirePositiveNumber(
    formData,
    "plannedQuantity",
    "productionRuns.plannedQuantity",
  );
  if (typeof plannedQuantity !== "number") return plannedQuantity;

  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    updateProductionRun(token, runId, { plannedQuantity }),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunUpdated" });
}

export async function startProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _p: ActionState,
  _f: FormData,
) {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    startProductionRun(token, runId),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunStarted" });
}

export async function pauseProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _p: ActionState,
  formData: FormData,
) {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    pauseProductionRun(token, runId, reason(formData) || undefined),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunPaused" });
}

export async function resumeProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _p: ActionState,
  _f: FormData,
) {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    resumeProductionRun(token, runId),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunResumed" });
}

export async function completeProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  const actualQuantity = requirePositiveNumber(
    formData,
    "actualQuantity",
    "productionRuns.actualQuantity",
  );
  if (typeof actualQuantity !== "number") return actualQuantity;

  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    completeProductionRun(token, runId, { actualQuantity }),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunCompleted" });
}

export async function cancelProductionRunAction(
  facilityId: string,
  lineId: string,
  runId: string,
  _p: ActionState,
  formData: FormData,
) {
  const denied = await gateProductionRunUpdate();
  if (denied) return denied;
  return runMutation(runPaths(facilityId, lineId, runId), (token) =>
    cancelProductionRun(token, runId, reason(formData) || optionalTextField(formData, "reason")),
  { authorize: canUpdateProductionRun, okKey: "toast.productionRunCancelled" });
}
