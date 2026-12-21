import type { AuthUser } from "@/lib/api/types";
import {
  canApproveFacility,
  canApproveProduct,
  canCreateFacility,
  canCreateProductionLine,
  canCreateProductionRun,
  canCreateProduct,
  canManageFactoryDevice,
  canCreateFieldOfficers,
  canCreateUsers,
  canManageFieldOfficers,
  canManageUsers,
  canApproveStampReconciliation,
  canManageBroadcasts,
  canManagePayments,
  canManagePrintPool,
  canOperateProductionLine,
  canOrderStamps,
  canReadAdminAudit,
  canRegisterFactoryDevice,
  canSubmitCipWindows,
  canSubmitMaintenanceWindows,
  canUpdateFacility,
  canUpdateProductionLine,
  canUpdateProductionRun,
  canUpdateProduct,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import { getSession } from "@/lib/dal";
import type { ActionState } from "@/lib/actions/state";

export const ACTION_FORBIDDEN: ActionState = { errorKey: "common.forbiddenAction" };

export type DeviceLifecycleScope = "factory" | "edge";

export async function resolveActionUser(): Promise<AuthUser | ActionState> {
  const session = await getSession();
  if (!session) return { errorKey: "auth.sessionExpired" };
  return session.user;
}

export function isActionState(value: AuthUser | ActionState): value is ActionState {
  return "errorKey" in value || "error" in value;
}

export function canMutateDeviceLifecycle(user: AuthUser, _scope: DeviceLifecycleScope): boolean {
  return canManageFactoryDevice(user);
}

export function assertFactoryDeviceManage(user: AuthUser): ActionState | null {
  return canManageFactoryDevice(user) ? null : ACTION_FORBIDDEN;
}

export function assertFactoryDeviceRegister(user: AuthUser): ActionState | null {
  return canRegisterFactoryDevice(user) ? null : ACTION_FORBIDDEN;
}

/** Printer register, reclassify, physical-profile approve — `factory-device:register`. */
export function assertFactoryRegistry(user: AuthUser): ActionState | null {
  return assertFactoryDeviceRegister(user);
}

export function assertPrintConfirmation(user: AuthUser): ActionState | null {
  return hasAdminSystem(user) ? null : ACTION_FORBIDDEN;
}

export function assertAdminAudit(user: AuthUser): ActionState | null {
  return canReadAdminAudit(user) ? null : ACTION_FORBIDDEN;
}

export function assertUserManage(user: AuthUser): ActionState | null {
  return canManageUsers(user) ? null : ACTION_FORBIDDEN;
}

export function assertUserCreate(user: AuthUser): ActionState | null {
  return canCreateUsers(user) ? null : ACTION_FORBIDDEN;
}

export function assertFieldOfficerCreate(user: AuthUser): ActionState | null {
  return canCreateFieldOfficers(user) ? null : ACTION_FORBIDDEN;
}

export function assertFieldOfficerManage(user: AuthUser): ActionState | null {
  return canManageFieldOfficers(user) ? null : ACTION_FORBIDDEN;
}

export function assertFacilityCreate(user: AuthUser): ActionState | null {
  return canCreateFacility(user) ? null : ACTION_FORBIDDEN;
}

export function assertFacilityUpdate(user: AuthUser): ActionState | null {
  return canUpdateFacility(user) ? null : ACTION_FORBIDDEN;
}

export function assertFacilityApprove(user: AuthUser): ActionState | null {
  return canApproveFacility(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductCreate(user: AuthUser): ActionState | null {
  return canCreateProduct(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductUpdate(user: AuthUser): ActionState | null {
  return canUpdateProduct(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductApprove(user: AuthUser): ActionState | null {
  return canApproveProduct(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductionLineCreate(user: AuthUser): ActionState | null {
  return canCreateProductionLine(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductionLineUpdate(user: AuthUser): ActionState | null {
  return canUpdateProductionLine(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductionRunCreate(user: AuthUser): ActionState | null {
  return canCreateProductionRun(user) ? null : ACTION_FORBIDDEN;
}

export function assertProductionRunUpdate(user: AuthUser): ActionState | null {
  return canUpdateProductionRun(user) ? null : ACTION_FORBIDDEN;
}

export function assertLineOperate(user: AuthUser): ActionState | null {
  return canOperateProductionLine(user) ? null : ACTION_FORBIDDEN;
}

export function assertAttachLinePrinter(user: AuthUser): ActionState | null {
  return canUpdateProductionLine(user) ? null : ACTION_FORBIDDEN;
}

export function assertLinePhysicalProfileDraft(user: AuthUser): ActionState | null {
  return canManagePrintPool(user) ? null : ACTION_FORBIDDEN;
}

export function assertPrintPoolManage(user: AuthUser): ActionState | null {
  return canManagePrintPool(user) ? null : ACTION_FORBIDDEN;
}

export function assertPaymentManage(user: AuthUser): ActionState | null {
  return canManagePayments(user) ? null : ACTION_FORBIDDEN;
}

export function assertUsageInvoicesRun(user: AuthUser): ActionState | null {
  return hasAdminSystem(user) ? null : ACTION_FORBIDDEN;
}

export function assertStampReconciliationRun(user: AuthUser): ActionState | null {
  return hasAdminSystem(user) ? null : ACTION_FORBIDDEN;
}

export function assertStampReconciliationReview(user: AuthUser): ActionState | null {
  return canApproveStampReconciliation(user) ? null : ACTION_FORBIDDEN;
}

export function assertCipSubmit(user: AuthUser): ActionState | null {
  return canSubmitCipWindows(user) ? null : ACTION_FORBIDDEN;
}

export function assertMaintenanceSubmit(user: AuthUser): ActionState | null {
  return canSubmitMaintenanceWindows(user) ? null : ACTION_FORBIDDEN;
}

export function assertBroadcastManage(user: AuthUser): ActionState | null {
  return canManageBroadcasts(user) ? null : ACTION_FORBIDDEN;
}