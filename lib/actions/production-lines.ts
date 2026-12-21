"use server";

import { canCreateProductionLine, canUpdateProductionLine } from "@/lib/auth/permissions";
import {
  commissionProductionLine,
  createProductionLine,
  decommissionProductionLine,
  listProductionLines,
  reactivateProductionLine,
  suspendProductionLine,
  updateProductionLine,
} from "@/lib/api/production-lines";
import {
  assertProductionLineCreate,
  assertProductionLineUpdate,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import type { ProductionLine } from "@/lib/api/types";
import { withAccessToken } from "@/lib/dal";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

async function gateProductionLineCreate(): Promise<ActionState | null> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  return assertProductionLineCreate(auth);
}

async function gateProductionLineUpdate(): Promise<ActionState | null> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  return assertProductionLineUpdate(auth);
}

function facilityPaths(facilityId: string, lineId?: string) {
  const paths = [`/facilities/${facilityId}`];
  if (lineId) paths.push(`/facilities/${facilityId}/production-lines/${lineId}`);
  return paths;
}

export async function createBoardProductionLineAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionLineCreate();
  if (denied) return denied;
  const facilityId = textField(formData, "facilityId");
  if (!facilityId) return { errorKey: "validation.requiredValue" };
  const required = requireAll(formData, [
    { name: "lineCode", errorKey: "productionLines.lineCodeRequired" },
    { name: "name", errorKey: "validation.requiredNameEn" },
  ]);
  if (required) return required;
  return runMutation(["/operations", `/facilities/${facilityId}`], (token) =>
    createProductionLine(token, facilityId, {
      lineCode: textField(formData, "lineCode"),
      name: textField(formData, "name"),
      description: optionalTextField(formData, "description"),
    }),
  { authorize: canCreateProductionLine, okKey: "toast.productionLineCreated" });
}

export async function createProductionLineAction(
  facilityId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionLineCreate();
  if (denied) return denied;
  const required = requireAll(formData, [
    { name: "lineCode", errorKey: "productionLines.lineCodeRequired" },
    { name: "name", errorKey: "validation.requiredNameEn" },
  ]);
  if (required) return required;

  const input = {
    lineCode: textField(formData, "lineCode"),
    name: textField(formData, "name"),
    description: optionalTextField(formData, "description"),
  };

  if (formData.get("_modal") === "1") {
    return runMutation(facilityPaths(facilityId), (token) =>
      createProductionLine(token, facilityId, input),
    { authorize: canCreateProductionLine, okKey: "toast.productionLineCreated" });
  }

  return runRedirect(async (token) => {
    const line = await createProductionLine(token, facilityId, input);
    return `/facilities/${facilityId}/production-lines/${line.id}`;
  }, canCreateProductionLine);
}

export async function updateProductionLineAction(
  facilityId: string,
  lineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await gateProductionLineUpdate();
  if (denied) return denied;
  return runMutation(facilityPaths(facilityId, lineId), (token) =>
    updateProductionLine(token, lineId, {
      name: optionalTextField(formData, "name"),
      description: optionalTextField(formData, "description"),
    }),
  { authorize: canUpdateProductionLine, okKey: "toast.productionLineUpdated" });
}

export async function commissionProductionLineAction(
  facilityId: string,
  lineId: string,
  _p: ActionState,
  _f: FormData,
) {
  const denied = await gateProductionLineUpdate();
  if (denied) return denied;
  return runMutation(facilityPaths(facilityId, lineId), (token) =>
    commissionProductionLine(token, lineId),
  { authorize: canUpdateProductionLine, okKey: "toast.productionLineCommissioned" });
}

export async function suspendProductionLineAction(
  facilityId: string,
  lineId: string,
  _p: ActionState,
  formData: FormData,
) {
  const denied = await gateProductionLineUpdate();
  if (denied) return denied;
  return runMutation(facilityPaths(facilityId, lineId), (token) =>
    suspendProductionLine(token, lineId, reason(formData) || undefined),
  { authorize: canUpdateProductionLine, okKey: "toast.productionLineSuspended" });
}

export async function reactivateProductionLineAction(
  facilityId: string,
  lineId: string,
  _p: ActionState,
  _f: FormData,
) {
  const denied = await gateProductionLineUpdate();
  if (denied) return denied;
  return runMutation(facilityPaths(facilityId, lineId), (token) =>
    reactivateProductionLine(token, lineId),
  { authorize: canUpdateProductionLine, okKey: "toast.productionLineReactivated" });
}

export async function loadActiveProductionLines(facilityId: string): Promise<ProductionLine[]> {
  if (!facilityId) return [];
  try {
    return await withAccessToken((token) =>
      listProductionLines(token, facilityId, { status: "ACTIVE" }),
    );
  } catch {
    return [];
  }
}

export async function decommissionProductionLineAction(
  facilityId: string,
  lineId: string,
  _p: ActionState,
  formData: FormData,
) {
  const denied = await gateProductionLineUpdate();
  if (denied) return denied;
  return runMutation(facilityPaths(facilityId, lineId), (token) =>
    decommissionProductionLine(token, lineId, reason(formData) || undefined),
  { authorize: canUpdateProductionLine, okKey: "toast.productionLineDecommissioned" });
}
