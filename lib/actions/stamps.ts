"use server";

import {
  activateStamps,
  affixStamps,
  allocateStamps,
  approveStampOrder,
  approveStampReturn,
  cancelStampOrder,
  createStampOrder,
  createStampReturn,
  deliverStamps,
  destroyStamps,
  markStampsInMarket,
  rejectStampOrder,
  reviewStampOrder,
  revokeStamps,
  submitStampOrder,
} from "@/lib/api/stamps";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

function stampIds(formData: FormData) {
  const selected = formData.getAll("stampId").map((value) => String(value).trim());
  const typed = String(formData.get("stampIds") ?? "")
    .split(/[\s,]+/)
    .map((id) => id.trim());
  return [...new Set([...selected, ...typed].filter(Boolean))];
}

export async function createStampOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  const facilityId = String(formData.get("facilityId") ?? "").trim();
  const productId = String(formData.get("productId") ?? "").trim();
  const markingTypeId = String(formData.get("markingTypeId") ?? "").trim();
  const requestedQty = Number(formData.get("requestedQty"));
  if (!organizationId) {
    return { errorKey: "common.selectOrganization" };
  }
  if (!facilityId) {
    return { errorKey: "common.selectFacility" };
  }
  if (!productId) {
    return { errorKey: "common.selectProduct" };
  }
  if (!markingTypeId) {
    return { errorKey: "common.selectType" };
  }
  if (!Number.isFinite(requestedQty) || requestedQty < 1) {
    return { errorKey: "common.quantity" };
  }
  const requestedDeliveryDate =
    String(formData.get("requestedDeliveryDate") ?? "").trim() || undefined;
  const notes = String(formData.get("notes") ?? "").trim() || undefined;
  const payload = {
    organizationId,
    facilityId,
    requestedDeliveryDate,
    notes,
    items: [{ productId, markingTypeId, requestedQty }],
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/stamps", (token) => createStampOrder(token, payload));
  }
  return runRedirect(async (token) => {
    const order = await createStampOrder(token, payload);
    return `/stamps/${order.id}`;
  });
}

export async function submitStampOrderAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/stamps/${id}`, (token) => submitStampOrder(token, id));
}

export async function reviewStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/stamps/${id}`, (token) =>
    reviewStampOrder(token, id, reason(formData) || undefined),
  );
}

export async function approveStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/stamps/${id}`, (token) =>
    approveStampOrder(token, id, reason(formData) || undefined),
  );
}

export async function rejectStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/stamps/${id}`, (token) =>
    rejectStampOrder(token, id, reason(formData) || undefined),
  );
}

export async function cancelStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return runMutation(`/stamps/${id}`, (token) =>
    cancelStampOrder(token, id, reason(formData) || undefined),
  );
}

export async function transitionStampsAction(
  kind:
    | "allocate"
    | "deliver"
    | "affix"
    | "activate"
    | "in-market"
    | "destroy"
    | "revoke",
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ids = stampIds(formData);
  const note = reason(formData) || undefined;
  const fn = {
    allocate: allocateStamps,
    deliver: deliverStamps,
    affix: affixStamps,
    activate: activateStamps,
    "in-market": markStampsInMarket,
    destroy: destroyStamps,
    revoke: revokeStamps,
  }[kind];
  return runMutation("/inventory", (token) => fn(token, ids, note));
}

export async function createStampReturnAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const selected = formData.getAll("stampId").map((value) => String(value).trim());
  const typed = String(formData.get("stampIds") ?? "")
    .split(/[\s,]+/)
    .map((id) => id.trim());
  const ids = [...new Set([...selected, ...typed].filter(Boolean))];
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  if (!organizationId) {
    return { errorKey: "inventory.returnNeedOrg" };
  }
  return runMutation("/inventory", (token) =>
    createStampReturn(token, {
      stampIds: ids,
      organizationId,
      facilityId: String(formData.get("facilityId") ?? "") || undefined,
      reasonCode: String(formData.get("reasonCode") ?? "").trim(),
      reason: reason(formData),
    }),
  );
}

export async function approveStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/inventory", (token) =>
    approveStampReturn(token, id, reason(formData) || undefined),
  );
}
