"use server";

import { hasAdminSystem, canManagePayments, canApproveStampReconciliation, canManageFactoryDevice, canOperateProductionLine, canRegisterFactoryDevice, canUpdateProductionLine, canManagePrintPool, canCreateTrace, canUpdateTrace, canCreateDistribution, canUpdateDistribution } from "@/lib/auth/permissions";
import { revalidatePath } from "next/cache";
import {
  activateEdgeGateway,
  provisionEdgeGateway,
  registerEdgeDevice,
  revokeEdgeDevice,
  rotateEdgeDeviceKey,
  rotateEdgeGatewayKey,
  suspendEdgeDevice,
  suspendEdgeGateway,
} from "@/features/edge/api";
import {
  approvePhysicalProfile,
  attachLinePrinter,
  closePrintPool,
  createLinePhysicalProfile,
  movePrintPoolRemainder,
  openPrintPool,
  setPrintConfirmation,
  postPrinterRunCommand,
  reclassifyFactoryDevice,
  registerFactoryDevice,
} from "@/lib/api/factory-print";
import {
  createDistributionPartner,
  setDistributionPartnerStatus,
  updateDistributionPartner,
  type DistributionPartnerStatus,
} from "@/features/distribution/api";
import { DISTRIBUTION_PARTNER_STATUSES } from "@/features/distribution/schemas";
import { markPaymentPaid, runUsageInvoices } from "@/features/payments/api";
import {
  cancelProductionLineSwitch,
  postProductionLineEvent,
  startProductionLine,
  switchProductionLine,
} from "@/lib/api/production-operations";
import {
  acknowledgeStampReconciliation,
  resolveStampReconciliation,
  runStampReconciliations,
} from "@/features/stamp-reconciliations/api";
import { cleanupExpiredUploads } from "@/lib/api/storage";
import { runDotcodeSelfTest } from "@/lib/api/dotcode";
import {
  allocateShipment,
  createShipment,
  createTraceEntity,
  dispatchShipment,
  packTraceEntity,
  receiveShipment,
  sealTraceEntity,
  unpackTraceEntity,
} from "@/lib/api/trace";
import {
  ACTION_FORBIDDEN,
  assertAttachLinePrinter,
  assertFactoryDeviceManage,
  assertFactoryDeviceRegister,
  assertFactoryRegistry,
  assertLineOperate,
  assertLinePhysicalProfileDraft,
  assertPaymentManage,
  assertPrintConfirmation,
  assertPrintPoolManage,
  assertStampReconciliationReview,
  assertStampReconciliationRun,
  assertUsageInvoicesRun,
  canMutateDeviceLifecycle,
  isActionState,
  resolveActionUser,
  type DeviceLifecycleScope,
} from "@/lib/actions/action-auth";
import { denyUnauthorizedMutation, mutationError, runMutation, type ActionState } from "@/lib/actions/state";
import { loadDeviceMonitorDetail } from "@/features/devices/api";
import { withAccessToken } from "@/lib/dal";
import { canShowPrinterRunControls } from "@/features/devices/monitor-device";
import { requireTextValue, textField } from "@/lib/validation/form-data";

function text(formData: FormData, name: string) {
  return textField(formData, name);
}

function ids(formData: FormData, name: string) {
  return text(formData, name)
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function optionalNumber(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function readDeviceKey(created: { deviceKey?: string } & Record<string, unknown>): string | undefined {
  for (const field of ["deviceKey", "registrationToken", "token", "secret"] as const) {
    const value = created[field];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

async function revealKey(
  path: string | string[],
  fn: (token: string) => Promise<{ deviceKey?: string } & Record<string, unknown>>,
): Promise<ActionState> {
  try {
    const created = await withAccessToken(fn, { persist: true });
    for (const item of Array.isArray(path) ? path : [path]) revalidatePath(item);
    const reveal = readDeviceKey(created);
    return {
      ok: true,
      okKey: reveal ? "ops.keyOnce" : "common.saved",
      ...(reveal ? { reveal } : {}),
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function runUsageInvoicesAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertUsageInvoicesRun(auth);
  if (denied) return denied;
  return runMutation("/payments", (token) => runUsageInvoices(token), {
    okKey: "ops.runInvoicesDone",
    authorize: hasAdminSystem,

  });
}

export async function markPaymentPaidAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertPaymentManage(auth);
  if (denied) return denied;
  const providerReference = requireTextValue(
    formData,
    "providerReference",
    "ops.providerReference",
  );
  if (typeof providerReference !== "string") return providerReference;
  return runMutation(["/payments", `/payments/${id}`], (token) =>
    markPaymentPaid(token, id, {
      provider: "BANK_TRANSFER",
      providerReference,
      notes: text(formData, "notes") || undefined,
    }),
  { authorize: canManagePayments });
}

export async function runStampCloseAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertStampReconciliationRun(auth);
  if (denied) return denied;
  return runMutation("/stamp-reconciliations", (token) =>
    runStampReconciliations(token),
  { authorize: hasAdminSystem });
}

export async function acknowledgeReconciliationAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertStampReconciliationReview(auth);
  if (denied) return denied;
  return runMutation(["/stamp-reconciliations", `/stamp-reconciliations/${id}`], (token) =>
    acknowledgeStampReconciliation(token, id, text(formData, "notes") || undefined),
  { authorize: canApproveStampReconciliation });
}

export async function resolveReconciliationAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertStampReconciliationReview(auth);
  if (denied) return denied;
  const notes = requireTextValue(formData, "notes", "common.reason");
  if (typeof notes !== "string") return notes;
  return runMutation(["/stamp-reconciliations", `/stamp-reconciliations/${id}`], (token) =>
    resolveStampReconciliation(token, id, notes),
  { authorize: canApproveStampReconciliation });
}

export async function provisionGatewayAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryDeviceManage(auth);
  if (denied) return denied;
  const required = ["organizationId", "facilityId", "gatewayCode", "hardwareSerial"] as const;
  for (const name of required) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  return revealKey("/edge", (token) =>
    provisionEdgeGateway(token, {
      organizationId: text(formData, "organizationId"),
      facilityId: text(formData, "facilityId"),
      gatewayCode: text(formData, "gatewayCode"),
      hardwareSerial: text(formData, "hardwareSerial"),
    }),
  );
}

export async function rotateGatewayKeyAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryDeviceManage(auth);
  if (denied) return denied;
  return revealKey(["/edge", `/edge/gateways/${id}`], (token) => rotateEdgeGatewayKey(token, id));
}

export async function suspendGatewayAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryDeviceManage(auth);
  if (denied) return denied;
  return runMutation(["/edge", `/edge/gateways/${id}`], (token) => suspendEdgeGateway(token, id), { authorize: canManageFactoryDevice });
}

export async function activateGatewayAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryDeviceManage(auth);
  if (denied) return denied;
  return runMutation(["/edge", `/edge/gateways/${id}`], (token) => activateEdgeGateway(token, id), { authorize: canManageFactoryDevice });
}

export async function registerEdgeDeviceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryDeviceRegister(auth);
  if (denied) return denied;
  for (const name of ["organizationId", "facilityId", "deviceCode", "type"] as const) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  return revealKey("/edge", (token) =>
    registerEdgeDevice(token, {
      organizationId: text(formData, "organizationId"),
      facilityId: text(formData, "facilityId"),
      deviceCode: text(formData, "deviceCode"),
      type: text(formData, "type"),
      edgeGatewayId: text(formData, "edgeGatewayId") || undefined,
      productionLineId: text(formData, "productionLineId") || undefined,
    }),
  );
}

export async function rotateDeviceKeyAction(
  id: string,
  scope: DeviceLifecycleScope,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  if (!canMutateDeviceLifecycle(auth, scope)) return ACTION_FORBIDDEN;
  return revealKey(
    ["/devices", `/devices/${id}`, "/edge", `/edge/devices/${id}`],
    (token) => rotateEdgeDeviceKey(token, id),
  );
}

export async function suspendDeviceAction(
  id: string,
  scope: DeviceLifecycleScope,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  if (!canMutateDeviceLifecycle(auth, scope)) return ACTION_FORBIDDEN;
  return runMutation(
    ["/devices", `/devices/${id}`, "/edge", `/edge/devices/${id}`],
    (token) => suspendEdgeDevice(token, id),
  { authorize: canManageFactoryDevice });
}

export async function revokeDeviceAction(
  id: string,
  scope: DeviceLifecycleScope,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  if (!canMutateDeviceLifecycle(auth, scope)) return ACTION_FORBIDDEN;
  return runMutation(
    ["/devices", `/devices/${id}`, "/edge", `/edge/devices/${id}`],
    (token) => revokeEdgeDevice(token, id),
  { authorize: canManageFactoryDevice });
}

export async function printerRunCommandAction(
  deviceId: string,
  command: "START" | "STOP",
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLineOperate(auth);
  if (denied) return denied;
  try {
    const row = await withAccessToken((token) => loadDeviceMonitorDetail(token, deviceId));
    if (!canShowPrinterRunControls(auth, row)) return ACTION_FORBIDDEN;
  } catch (error) {
    return mutationError(error);
  }
  return runMutation(
    ["/devices", `/devices/${deviceId}`, "/operations"],
    (token) => postPrinterRunCommand(token, deviceId, command),
    { authorize: canOperateProductionLine, okKey: command === "START" ? "devicesDetail.startPrintRunDone" : "devicesDetail.stopPrintRunDone" });
}

export async function registerPrinterAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryRegistry(auth);
  if (denied) return denied;
  for (const name of ["facilityId", "deviceCode", "printerClass"] as const) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  try {
    const created = await withAccessToken(
      (token) =>
        registerFactoryDevice(token, {
          facilityId: text(formData, "facilityId"),
          deviceCode: text(formData, "deviceCode"),
          printerClass: text(formData, "printerClass"),
        }),
      { persist: true },
    );
    revalidatePath("/devices");
    const deviceId = created.id ?? (created as { deviceId?: string }).deviceId;
    const reveal = readDeviceKey(created as { deviceKey?: string } & Record<string, unknown>);
    return {
      ok: true,
      okKey: reveal ? "ops.keyOnce" : "common.saved",
      ...(reveal ? { reveal } : {}),
      detailHref: deviceId ? `/devices/${deviceId}` : undefined,
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function reclassifyPrinterAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryRegistry(auth);
  if (denied) return denied;
  const id = requireTextValue(formData, "deviceId", "validation.requiredValue");
  if (typeof id !== "string") return id;
  const printerClass = requireTextValue(formData, "printerClass", "ops.printerClass");
  if (typeof printerClass !== "string") return printerClass;
  return runMutation(["/devices", `/devices/${id}`], (token) =>
    reclassifyFactoryDevice(token, id, printerClass),
  { authorize: canRegisterFactoryDevice });
}

export async function setPrintConfirmationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertPrintConfirmation(auth);
  if (denied) return denied;
  const id = requireTextValue(formData, "deviceId", "validation.requiredValue");
  if (typeof id !== "string") return id;
  const required = formData.get("required") === "1" || formData.get("required") === "true";
  return runMutation(`/devices/${id}`, (token) =>
    setPrintConfirmation(token, id, required),
  { authorize: hasAdminSystem });
}

export async function approveProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFactoryRegistry(auth);
  if (denied) return denied;
  const id = requireTextValue(formData, "profileId", "ops.profileId");
  if (typeof id !== "string") return id;
  return runMutation("/devices", (token) => approvePhysicalProfile(token, id), { authorize: canRegisterFactoryDevice });
}

function linePrinterPaths(facilityId: string, productionLineId: string) {
  return [
    "/devices",
    "/operations",
    `/operations/${productionLineId}`,
    `/facilities/${facilityId}`,
    `/facilities/${facilityId}/production-lines/${productionLineId}`,
  ];
}

export async function attachLinePrinterAction(
  productionLineId: string,
  facilityId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertAttachLinePrinter(auth);
  if (denied) return denied;
  const deviceId = requireTextValue(formData, "deviceId", "validation.requiredValue");
  if (typeof deviceId !== "string") return deviceId;
  return runMutation(linePrinterPaths(facilityId, productionLineId), (token) =>
    attachLinePrinter(token, productionLineId, deviceId),
  { authorize: canUpdateProductionLine });
}

export async function createLinePhysicalProfileAction(
  productionLineId: string,
  facilityId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLinePhysicalProfileDraft(auth);
  if (denied) return denied;
  const deviceId = requireTextValue(formData, "deviceId", "validation.requiredValue");
  if (typeof deviceId !== "string") return deviceId;
  const pitchMm = optionalNumber(formData, "pitchMm");
  const speedMPerMin = optionalNumber(formData, "speedMPerMin");
  if (pitchMm == null || speedMPerMin == null) {
    return { ok: false, errorKey: "validation.requiredValue" };
  }
  return runMutation(linePrinterPaths(facilityId, productionLineId), (token) =>
    createLinePhysicalProfile(token, productionLineId, deviceId, {
      pitchMm,
      speedMPerMin,
    }),
  { authorize: canManagePrintPool });
}

export async function openPrintPoolAction(
  stampBatchId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertPrintPoolManage(auth);
  if (denied) return denied;
  const quantity = optionalNumber(formData, "quantity");
  const productionLineId = text(formData, "productionLineId") || undefined;
  const paths = [`/stamps/batches/${stampBatchId}`];
  if (productionLineId) paths.push(`/operations/${productionLineId}`);
  return runMutation(paths, (token) =>
    openPrintPool(token, stampBatchId, {
      productionLineId,
      quantity,
    }),
  { authorize: canManagePrintPool });
}

export async function closePrintPoolAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertPrintPoolManage(auth);
  if (denied) return denied;
  const poolId = requireTextValue(formData, "poolId", "validation.requiredValue");
  if (typeof poolId !== "string") return poolId;
  const batchId = text(formData, "stampBatchId");
  return runMutation(batchId ? `/stamps/batches/${batchId}` : "/stamps/batches", (token) =>
    closePrintPool(token, poolId),
  { authorize: canManagePrintPool });
}

export async function movePrintRemainderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertPrintPoolManage(auth);
  if (denied) return denied;
  const poolId = requireTextValue(formData, "poolId", "validation.requiredValue");
  if (typeof poolId !== "string") return poolId;
  const productionLineId = requireTextValue(
    formData,
    "productionLineId",
    "ops.productionLineId",
  );
  if (typeof productionLineId !== "string") return productionLineId;
  const batchId = text(formData, "stampBatchId");
  const paths = batchId
    ? [`/stamps/batches/${batchId}`, `/operations/${productionLineId}`]
    : ["/stamps/batches", `/operations/${productionLineId}`];
  return runMutation(paths, (token) =>
    movePrintPoolRemainder(token, poolId, productionLineId),
  { authorize: canManagePrintPool });
}

export async function createPartnerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  for (const name of ["code", "nameEn", "nameAm", "type"] as const) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  return runMutation("/distribution", (token) =>
    createDistributionPartner(token, organizationId, {
      code: text(formData, "code"),
      nameEn: text(formData, "nameEn"),
      nameAm: text(formData, "nameAm"),
      type: text(formData, "type"),
      regionId: text(formData, "regionId") || undefined,
      latitude: optionalNumber(formData, "latitude"),
      longitude: optionalNumber(formData, "longitude"),
      distributionRadiusKm: optionalNumber(formData, "distributionRadiusKm"),
    }),
  { authorize: canCreateDistribution });
}

export async function updatePartnerAction(
  organizationId: string,
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const nameEn = requireTextValue(formData, "nameEn", "validation.requiredValue");
  if (typeof nameEn !== "string") return nameEn;
  const nameAm = requireTextValue(formData, "nameAm", "validation.requiredValue");
  if (typeof nameAm !== "string") return nameAm;
  return runMutation(["/distribution", `/distribution/${id}`], (token) =>
    updateDistributionPartner(token, organizationId, id, {
      nameEn,
      nameAm,
      regionId: text(formData, "regionId") || undefined,
      addressLine1: text(formData, "addressLine1") || undefined,
      latitude: optionalNumber(formData, "latitude"),
      longitude: optionalNumber(formData, "longitude"),
      distributionRadiusKm: optionalNumber(formData, "distributionRadiusKm"),
    }),
  { authorize: canUpdateDistribution });
}

export async function setPartnerStatusAction(
  organizationId: string,
  id: string,
  status: DistributionPartnerStatus,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  if (!(DISTRIBUTION_PARTNER_STATUSES as readonly string[]).includes(status)) {
    return { errorKey: "validation.requiredStatus" };
  }
  return runMutation(["/distribution", `/distribution/${id}`], (token) =>
    setDistributionPartnerStatus(token, organizationId, id, status),
  { authorize: canUpdateDistribution });
}

function machineEvent(formData: FormData, eventType: string) {
  const now = Date.now().toString();
  return {
    eventType,
    externalEventId: text(formData, "externalEventId") || `line-event-${now}`,
    localSequence: text(formData, "localSequence") || now,
    eventTime: new Date().toISOString(),
    faultMessage: text(formData, "faultMessage") || undefined,
  };
}

export async function sendLineEventAction(
  productionLineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLineOperate(auth);
  if (denied) return denied;
  const eventType = text(formData, "eventType") || "HEARTBEAT";
  return runMutation(`/operations/${productionLineId}`, (token) =>
    postProductionLineEvent(token, productionLineId, machineEvent(formData, eventType)),
  { authorize: canOperateProductionLine });
}

export async function startLineAction(
  productionLineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLineOperate(auth);
  if (denied) return denied;
  for (const name of ["productId", "productVariantId", "stampBatchId", "reason"] as const) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  return runMutation(`/operations/${productionLineId}`, (token) =>
    startProductionLine(token, productionLineId, {
      productId: text(formData, "productId"),
      productVariantId: text(formData, "productVariantId"),
      stampBatchId: text(formData, "stampBatchId"),
      productPackagingId: text(formData, "productPackagingId") || undefined,
      reason: text(formData, "reason"),
    }),
  { authorize: canOperateProductionLine });
}

export async function switchLineAction(
  productionLineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLineOperate(auth);
  if (denied) return denied;
  for (const name of ["productId", "productVariantId", "stampBatchId", "mode", "reason"] as const) {
    const value = requireTextValue(formData, name, "validation.requiredValue");
    if (typeof value !== "string") return value;
  }
  const mode = text(formData, "mode");
  const afterCount = text(formData, "afterCount");
  if (mode === "AFTER_COUNT" && !afterCount) {
    return { errorKey: "validation.requiredValue" };
  }
  return runMutation(`/operations/${productionLineId}`, (token) =>
    switchProductionLine(token, productionLineId, {
      productId: text(formData, "productId"),
      productVariantId: text(formData, "productVariantId"),
      stampBatchId: text(formData, "stampBatchId"),
      mode,
      afterCount: afterCount || undefined,
      reason: text(formData, "reason"),
    }),
  { authorize: canOperateProductionLine });
}

export async function cancelSwitchAction(
  productionLineId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertLineOperate(auth);
  if (denied) return denied;
  const reason = requireTextValue(formData, "reason", "common.reason");
  if (typeof reason !== "string") return reason;
  return runMutation(`/operations/${productionLineId}`, (token) =>
    cancelProductionLineSwitch(token, productionLineId, reason),
  { authorize: canOperateProductionLine });
}

export async function createTraceEntityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canCreateTrace);
  if (denied) return denied;
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const entityType = requireTextValue(formData, "entityType", "ops.entityType");
  if (typeof entityType !== "string") return entityType;
  const externalIdentifier = requireTextValue(formData, "externalIdentifier", "ops.externalId");
  if (typeof externalIdentifier !== "string") return externalIdentifier;
  try {
    const created = await withAccessToken(
      (token) =>
        createTraceEntity(token, organizationId, {
          entityType,
          externalIdentifier,
          facilityId: text(formData, "facilityId") || undefined,
          productId: text(formData, "productId") || undefined,
        }),
      { persist: true },
    );
    revalidatePath("/shipments");
    const id = created.id;
    return {
      ok: true,
      okKey: "common.saved",
      detailHref: id
        ? `/shipments/entities/${id}?organizationId=${encodeURIComponent(organizationId)}`
        : undefined,
      detailLabelKey: "ops.openTraceEntity",
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function packEntityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "entityId", "ops.entityId");
  if (typeof id !== "string") return id;
  const stampIds = ids(formData, "stampIds");
  const childEntityIds = ids(formData, "childEntityIds");
  if (!stampIds.length && !childEntityIds.length) {
    return { errorKey: "validation.requiredValue" };
  }
  return runMutation(["/shipments", `/shipments/entities/${id}`], (token) =>
    packTraceEntity(token, organizationId, id, {
      stampIds: stampIds.length ? stampIds : undefined,
      childEntityIds: childEntityIds.length ? childEntityIds : undefined,
    }),
  { authorize: canUpdateTrace });
}

export async function sealEntityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "entityId", "ops.entityId");
  if (typeof id !== "string") return id;
  return runMutation(["/shipments", `/shipments/entities/${id}`], (token) =>
    sealTraceEntity(token, organizationId, id),
  { authorize: canUpdateTrace });
}

export async function unpackEntityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "entityId", "ops.entityId");
  if (typeof id !== "string") return id;
  const stampIds = ids(formData, "stampIds");
  const childEntityIds = ids(formData, "childEntityIds");
  return runMutation(["/shipments", `/shipments/entities/${id}`], (token) =>
    unpackTraceEntity(token, organizationId, id, {
      stampIds: stampIds.length ? stampIds : undefined,
      childEntityIds: childEntityIds.length ? childEntityIds : undefined,
    }),
  { authorize: canUpdateTrace });
}

export async function createShipmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canCreateTrace);
  if (denied) return denied;
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  try {
    const created = await withAccessToken(
      (token) =>
        createShipment(token, organizationId, {
          sourceFacilityId: text(formData, "sourceFacilityId") || undefined,
          destinationFacilityId: text(formData, "destinationFacilityId") || undefined,
          sourceName: text(formData, "sourceName") || undefined,
          destinationName: text(formData, "destinationName") || undefined,
        }),
      { persist: true },
    );
    revalidatePath("/shipments");
    const id = created.id;
    return {
      ok: true,
      okKey: "common.saved",
      detailHref: id
        ? `/shipments/loads/${id}?organizationId=${encodeURIComponent(organizationId)}`
        : undefined,
      detailLabelKey: "ops.openShipment",
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function allocateShipmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "shipmentId", "ops.shipmentId");
  if (typeof id !== "string") return id;
  const entityIds = ids(formData, "entityIds");
  if (!entityIds.length) return { errorKey: "validation.requiredValue" };
  return runMutation(["/shipments", `/shipments/loads/${id}`], (token) =>
    allocateShipment(token, organizationId, id, entityIds),
  { authorize: canUpdateTrace });
}

export async function dispatchShipmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "shipmentId", "ops.shipmentId");
  if (typeof id !== "string") return id;
  return runMutation(["/shipments", `/shipments/loads/${id}`], (token) =>
    dispatchShipment(token, organizationId, id),
  { authorize: canUpdateTrace });
}

export async function receiveShipmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = requireTextValue(formData, "organizationId", "validation.requiredValue");
  if (typeof organizationId !== "string") return organizationId;
  const id = requireTextValue(formData, "shipmentId", "ops.shipmentId");
  if (typeof id !== "string") return id;
  return runMutation(["/shipments", `/shipments/loads/${id}`], (token) =>
    receiveShipment(token, organizationId, id),
  { authorize: canUpdateTrace });
}

export async function dotcodeSelfTestAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/issuance", (token) => runDotcodeSelfTest(token), {
    okKey: "ops.selfTestOk",
    authorize: hasAdminSystem,

  });
}

export async function cleanupUploadsAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/jobs", (token) => cleanupExpiredUploads(token), {
    okKey: "ops.cleanupDone",
    authorize: hasAdminSystem,

  });
}
