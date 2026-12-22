"use server";

import { canManageFieldOfficers } from "@/lib/auth/permissions";
import {
  FIELD_OFFICER_LIST_STATUSES,
  type FieldOfficerListStatus,
} from "@/features/field-officers/field-officers-list-query";

import { revalidatePath } from "next/cache";
import {
  createFieldOfficer,
  patchFieldOfficerStatus,
  type FieldOfficerCreateInput,
} from "@/features/field-officers/api";
import {
  assertFieldOfficerCreate,
  assertFieldOfficerManage,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import {
  mutationError,
  runMutation,
  type ActionState,
} from "@/lib/actions/state";
import { withAccessToken } from "@/lib/dal";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";
import { isValidEgmsUsername } from "@/lib/validation/username";

async function requireFieldOfficerCreator() {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFieldOfficerCreate(auth);
  if (denied) return denied;
  return auth;
}

async function requireFieldOfficerManager() {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertFieldOfficerManage(auth);
  if (denied) return denied;
  return auth;
}

export async function createFieldOfficerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireFieldOfficerCreator();
  if (isActionState(auth)) return auth;

  const required = requireAll(formData, [
    { name: "username", errorKey: "validation.requiredUsername" },
    { name: "email", errorKey: "validation.requiredEmail" },
    { name: "firstName", errorKey: "validation.requiredFirstName" },
    { name: "lastName", errorKey: "validation.requiredLastName" },
  ]);
  if (required) return required;

  const username = textField(formData, "username");
  if (!isValidEgmsUsername(username)) {
    return { errorKey: "validation.invalidUsername" };
  }

  const email = textField(formData, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { errorKey: "validation.invalidEmail" };
  }

  const input: FieldOfficerCreateInput = {
    username,
    email,
    firstName: textField(formData, "firstName"),
    lastName: textField(formData, "lastName"),
    phone: optionalTextField(formData, "phone"),
    middleName: optionalTextField(formData, "middleName"),
  };

  try {
    await withAccessToken((token) => createFieldOfficer(token, input), {
      persist: true,
    });
    revalidatePath("/field-officers");
    revalidatePath("/", "layout");
    return { ok: true, okKey: "toast.fieldOfficerCreated" };
  } catch (error) {
    return mutationError(error);
  }
}

function isFieldOfficerStatus(value: string): value is FieldOfficerListStatus {
  return (FIELD_OFFICER_LIST_STATUSES as readonly string[]).includes(value);
}

export async function patchFieldOfficerStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireFieldOfficerManager();
  if (isActionState(auth)) return auth;

  const rawStatus = textField(formData, "status").trim();
  if (!isFieldOfficerStatus(rawStatus)) return { errorKey: "validation.requiredStatus" };
  const status = rawStatus;

  const reason = optionalTextField(formData, "reason");
  const needsReason =
    status === "ON_LEAVE" ||
    status === "SUSPENDED" ||
    status === "DEACTIVATED";
  if (needsReason && !reason) {
    return { errorKey: "fieldOfficers.reasonRequired" };
  }

  return runMutation(
    "/field-officers",
    (token) =>
      patchFieldOfficerStatus(token, id, {
        status,
        reason,
      }),
    formData.get("_modal") === "1"
      ? { authorize: canManageFieldOfficers, layout: true, okKey: "toast.fieldOfficerStatusUpdated" }
      : { authorize: canManageFieldOfficers, okKey: "toast.fieldOfficerStatusUpdated" });
}
