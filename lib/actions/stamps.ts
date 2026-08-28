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
import {
  runMutation,
  runOrgMutation,
  runOrgRedirect,
  type ActionState,
} from "@/lib/actions/state";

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
  const items: { productId: string; markingTypeId: string; requestedQty: number }[] = [];
  for (const [key, value] of formData.entries()) {
    const match = /^items\[(\d+)\]\.(productId|markingTypeId|requestedQty)$/.exec(key);
    if (!match) continue;
    const index = Number(match[1]);
    const field = match[2] as "productId" | "markingTypeId" | "requestedQty";
    items[index] ??= { productId: "", markingTypeId: "", requestedQty: 0 };
    if (field === "requestedQty") items[index].requestedQty = Number(value);
    else items[index][field] = String(value);
  }
  const cleaned = items.filter(
    (item) => item?.productId && item.markingTypeId && item.requestedQty > 0,
  );
  return runOrgRedirect(async (token, organization) => {
    const order = await createStampOrder(token, {
      organizationId: organization.id,
      facilityId: String(formData.get("facilityId") ?? ""),
      requestedDeliveryDate:
        String(formData.get("requestedDeliveryDate") ?? "") || undefined,
      notes: String(formData.get("notes") ?? "") || undefined,
      items: cleaned,
    });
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
  const stampIds = [...new Set([...selected, ...typed].filter(Boolean))];
  return runOrgMutation("/inventory", (token, organization) =>
    createStampReturn(token, {
      stampIds,
      organizationId: organization.id,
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
