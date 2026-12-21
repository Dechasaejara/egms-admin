"use server";

import { canApproveStamps, canManageStamps, canOrderStamps } from "@/lib/auth/permissions";
import {
  STAMP_RETURN_REASON_CODES,
  type AuthUser,
  type StampReturnReasonCode,
} from "@/lib/api/types";
import {
  activateStamps,
  affixStamps,
  allocateStamps,
  approveStampOrder,
  approveStampReturn,
  cancelStampOrder,
  cancelStampReturn,
  createStampOrder,
  createStampReturn,
  deliverStamps,
  cancelStamps,
  destroyStamps,
  markStampsInMarket,
  quarantineStamps,
  recallStamps,
  receiveStampReturn,
  rejectStampOrder,
  rejectStampReturn,
  releaseQuarantineStamps,
  reviewStampOrder,
  revokeStamps,
  seizeStamps,
  submitStampOrder,
  verifyStampReturn,
} from "@/lib/api/stamps";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import { stampOrderPath } from "@/lib/stamp-nav";
import { revalidateStampHierarchy } from "@/lib/stamp-revalidate";
import {
  optionalTextField,
  requirePositiveNumber,
  requireTextValue,
  textField,
} from "@/lib/validation/form-data";

function reason(formData: FormData) {
  return String(formData.get("reason") ?? "").trim();
}

async function mutateStampOrder(
  id: string,
  fn: (token: string) => Promise<unknown>,
  okKey: string,
  authorize: (user: AuthUser) => boolean,
) {
  const result = await runMutation(`/stamps/${id}`, fn, { authorize, okKey });
  if (result.ok) revalidateStampHierarchy({ orderId: id });
  return result;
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
  const organizationId = textField(formData, "organizationId");
  const facilityId = optionalTextField(formData, "facilityId");
  const portId = optionalTextField(formData, "portId");
  const productId = textField(formData, "productId");
  const markingTypeId = textField(formData, "markingTypeId");

  if (!organizationId) {
    return { errorKey: "common.selectOrganization" };
  }
  if (facilityId && portId) {
    return { errorKey: "stamps.locationExclusive" };
  }
  if (!facilityId && !portId) {
    return { errorKey: "stamps.locationRequired" };
  }
  if (!productId) return { errorKey: "common.selectProduct" };
  if (!markingTypeId) return { errorKey: "common.selectType" };

  const productionLineId = optionalTextField(formData, "productionLineId");
  const productVariantId = optionalTextField(formData, "productVariantId");
  if (facilityId && !productionLineId) {
    return { errorKey: "stamps.productionLineRequired" };
  }
  if (portId && productionLineId) {
    return { errorKey: "stamps.importerNoLine" };
  }

  const requestedQty = requirePositiveNumber(formData, "requestedQty", "common.quantity");
  if (typeof requestedQty !== "number") return requestedQty;
  const requestedDeliveryDate = optionalTextField(formData, "requestedDeliveryDate");
  const notes = optionalTextField(formData, "notes");
  const payload = {
    organizationId,
    ...(facilityId ? { facilityId } : { portId: portId! }),
    requestedDeliveryDate,
    notes,
    items: [
      {
        productId,
        markingTypeId,
        requestedQty,
        ...(productionLineId ? { productionLineId } : {}),
        ...(productVariantId ? { productVariantId } : {}),
      },
    ],
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/stamps", (token) => createStampOrder(token, payload), {
      okKey: "toast.stampOrderCreated",
      authorize: canOrderStamps,

    });
  }
  return runRedirect(async (token) => {
    const order = await createStampOrder(token, payload);
    return stampOrderPath(order.id);
  }, canOrderStamps);
}

export async function submitStampOrderAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return mutateStampOrder(id, (token) => submitStampOrder(token, id), "toast.stampTransitionComplete", canOrderStamps);
}

export async function reviewStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return mutateStampOrder(
    id,
    (token) => reviewStampOrder(token, id, reason(formData) || undefined),
    "toast.stampTransitionComplete",
    canApproveStamps,
  );
}

export async function approveStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return mutateStampOrder(
    id,
    (token) => approveStampOrder(token, id, reason(formData) || undefined),
    "toast.stampTransitionComplete",
    canApproveStamps,
  );
}

export async function rejectStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return mutateStampOrder(
    id,
    (token) => rejectStampOrder(token, id, reason(formData) || undefined),
    "toast.stampTransitionComplete",
    canApproveStamps,
  );
}

export async function cancelStampOrderAction(
  id: string,
  _p: ActionState,
  formData: FormData,
) {
  return mutateStampOrder(
    id,
    (token) => cancelStampOrder(token, id, reason(formData) || undefined),
    "toast.stampTransitionComplete",
    canOrderStamps,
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
    | "revoke"
    | "cancel"
    | "quarantine"
    | "release-quarantine"
    | "recall"
    | "seize",
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ids = stampIds(formData);
  if (!ids.length) {
    return { errorKey: "inventory.noSelection" };
  }
  const note = reason(formData) || undefined;
  const fn = {
    allocate: allocateStamps,
    deliver: deliverStamps,
    affix: affixStamps,
    activate: activateStamps,
    "in-market": markStampsInMarket,
    destroy: destroyStamps,
    revoke: revokeStamps,
    cancel: cancelStamps,
    quarantine: quarantineStamps,
    "release-quarantine": releaseQuarantineStamps,
    recall: recallStamps,
    seize: seizeStamps,
  }[kind];
  return runMutation(
    ["/inventory", ...ids.map((stampId) => `/inventory/${stampId}`)],
    (token) => fn(token, ids, note),
    { authorize: canManageStamps, layout: true, okKey: "toast.inventoryTransitionComplete" });
}

export async function transitionStampAction(
  kind:
    | "allocate"
    | "deliver"
    | "affix"
    | "activate"
    | "in-market"
    | "destroy"
    | "revoke"
    | "cancel"
    | "quarantine"
    | "release-quarantine"
    | "recall"
    | "seize",
  stampId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const payload = new FormData();
  payload.append("stampId", stampId);
  const note = reason(formData);
  if (note) payload.append("reason", note);
  return transitionStampsAction(kind, _prev, payload);
}

export async function createStampReturnAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ids = stampIds(formData);
  const organizationId = textField(formData, "organizationId");
  if (!ids.length) {
    return { errorKey: "inventory.stampId" };
  }
  if (!organizationId) {
    return { errorKey: "inventory.returnNeedOrg" };
  }
  const reasonCode = textField(formData, "reasonCode");
  if (!reasonCode) return { errorKey: "common.reasonCode" };
  if (!(STAMP_RETURN_REASON_CODES as readonly string[]).includes(reasonCode)) {
    return { errorKey: "common.reasonCode" };
  }
  const reasonText = requireTextValue(formData, "reason", "common.reason");
  if (typeof reasonText !== "string") return reasonText;
  return runMutation("/inventory", (token) =>
    createStampReturn(token, {
      stampIds: ids,
      organizationId,
      facilityId: optionalTextField(formData, "facilityId"),
      reasonCode: reasonCode as StampReturnReasonCode,
      reason: reasonText,
    }),
  { authorize: canOrderStamps, okKey: "toast.inventoryTransitionComplete" });
}

async function mutateStampReturn(
  id: string,
  fn: (token: string) => Promise<unknown>,
  okKey: string,
  authorize: (user: AuthUser) => boolean,
) {
  return runMutation("/inventory", (token) => fn(token), { authorize, okKey });
}

export async function cancelStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return mutateStampReturn(
    id,
    (token) => cancelStampReturn(token, id, reason(formData) || undefined),
    "toast.inventoryTransitionComplete",
    canOrderStamps,
  );
}

export async function rejectStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rejectReason = requireTextValue(formData, "reason", "common.reason");
  if (typeof rejectReason !== "string") return rejectReason;
  return mutateStampReturn(
    id,
    (token) => rejectStampReturn(token, id, rejectReason),
    "toast.inventoryTransitionComplete",
    canApproveStamps,
  );
}

export async function approveStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return mutateStampReturn(
    id,
    (token) => approveStampReturn(token, id, reason(formData) || undefined),
    "toast.inventoryReturnApproved",
    canApproveStamps,
  );
}

export async function receiveStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return mutateStampReturn(
    id,
    (token) => receiveStampReturn(token, id, reason(formData) || undefined),
    "toast.inventoryTransitionComplete",
    canApproveStamps,
  );
}

export async function verifyStampReturnAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return mutateStampReturn(
    id,
    (token) => verifyStampReturn(token, id, reason(formData) || undefined),
    "toast.inventoryTransitionComplete",
    canApproveStamps,
  );
}
