"use server";

import type { Organization } from "@/lib/api/types";

import { query } from "@/lib/query";

import type { QueryResult } from "@/lib/query";

import { listOrganizationsForScopePicker } from "@/lib/api/organizations";

import { canManageUsers } from "@/lib/auth/permissions";
import { revalidatePath } from "next/cache";
import {
  activateUser,
  assignUserRoles,
  createUser,
  deleteUser,
  linkKeycloakUser,
  removeUserRole,
  resetUserPassword,
  revokeUserSessions,
  suspendUser,
  unlockUserLogin,
  updateUser,
  type CreateUserInput,
} from "@/features/users/api";
import { ApiError } from "@/lib/api/client";
import {
  USER_TYPES,
  type AuthUser,
  type TemporaryPasswordResult,
} from "@/lib/api/types";
import {
  assertUserCreate,
  assertUserManage,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import {
  mutationError,
  runMutation,
  runRedirect,
  type ActionState,
} from "@/lib/actions/state";
import { withAccessToken } from "@/lib/dal";
import { temporaryPasswordFrom } from "@/features/account/user-account";
import { apiErrorState } from "@/lib/validation/api-errors";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";
import { isValidEgmsUsername } from "@/lib/validation/username";

async function requireUserManager(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertUserManage(auth);
  if (denied) return denied;
  return auth;
}

async function requireUserCreator(): Promise<AuthUser | ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertUserCreate(auth);
  if (denied) return denied;
  return auth;
}

function temporaryPasswordState(
  result: TemporaryPasswordResult,
  options: { okKey: string; detailHref?: string; detailLabelKey?: string },
): ActionState {
  const password = temporaryPasswordFrom(result);
  const expiresAt = result.temporaryPasswordExpiresAt?.trim() || undefined;
  return {
    ok: true,
    okKey: options.okKey,
    reveal: password,
    revealExpiresAt: expiresAt,
    revealKind: password ? "temporaryPassword" : undefined,
    detailHref: options.detailHref,
    detailLabelKey: options.detailLabelKey,
  };
}

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserCreator();
  if (isActionState(auth)) return auth;
  const required = requireAll(formData, [
    { name: "username", errorKey: "validation.requiredUsername" },
    { name: "email", errorKey: "validation.requiredEmail" },
    { name: "firstName", errorKey: "validation.requiredFirstName" },
    { name: "lastName", errorKey: "validation.requiredLastName" },
    { name: "userType", errorKey: "validation.requiredType" },
  ]);
  if (required) return required;

  const userType = textField(formData, "userType");
  if (!(USER_TYPES as readonly string[]).includes(userType)) {
    return { errorKey: "validation.requiredType" };
  }

  const username = textField(formData, "username");
  if (!isValidEgmsUsername(username)) {
    return { errorKey: "validation.invalidUsername" };
  }

  const email = textField(formData, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { errorKey: "validation.invalidEmail" };
  }

  const input: CreateUserInput = {
    username,
    email,
    firstName: textField(formData, "firstName"),
    lastName: textField(formData, "lastName"),
    userType,
    phone: optionalTextField(formData, "phone"),
    middleName: optionalTextField(formData, "middleName"),
    organizationId: optionalTextField(formData, "organizationId"),
  };

  try {
    const created = await withAccessToken(
      (token) => createUser(token, input),
      { persist: true },
    );
    revalidatePath("/users");
    revalidatePath("/", "layout");
    return temporaryPasswordState(created, {
      okKey: "toast.userCreated",
      detailHref: `/users/${created.id}`,
      detailLabelKey: "users.openCreated",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 502) {
      const message = error.message.toLowerCase();
      if (
        error.code === "EXTERNAL_SERVICE_ERROR" &&
        message.includes("keycloak") &&
        /\b400\b/.test(message)
      ) {
        return { errorKey: "users.createKeycloakRejected" };
      }
      if (
        error.code === "EXTERNAL_SERVICE_ERROR" &&
        message.includes("keycloak")
      ) {
        return apiErrorState(error);
      }
      return { errorKey: "users.createKeycloakUnreachable" };
    }
    return mutationError(error);
  }
}

export async function updateUserAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  const userType = String(formData.get("userType") ?? "").trim();
  if (userType && !(USER_TYPES as readonly string[]).includes(userType)) {
    return { errorKey: "validation.requiredType" };
  }
  return runMutation(
    `/users/${id}`,
    (token) =>
      updateUser(token, id, {
        email: String(formData.get("email") ?? "") || undefined,
        firstName: String(formData.get("firstName") ?? "") || undefined,
        lastName: String(formData.get("lastName") ?? "") || undefined,
        phone: String(formData.get("phone") ?? "") || undefined,
        userType: userType || undefined,
      }),
    formData.get("_modal") === "1"
      ? { authorize: canManageUsers, layout: true, okKey: "toast.userUpdated" }
      : { authorize: canManageUsers, okKey: "toast.userUpdated" });
}

export async function activateUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runMutation(`/users/${id}`, (token) => activateUser(token, id), {
    okKey: "toast.userActivated",
    authorize: canManageUsers,

  });
}

export async function suspendUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runMutation(`/users/${id}`, (token) => suspendUser(token, id), {
    okKey: "toast.userSuspended",
    authorize: canManageUsers,

  });
}

export async function resetUserPasswordAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  try {
    const result = await withAccessToken(
      (token) => resetUserPassword(token, id),
      { persist: true },
    );
    revalidatePath(`/users/${id}`);
    revalidatePath("/users");
    return temporaryPasswordState(result, {
      okKey: "toast.userPasswordReset",
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 409) {
        return { errorKey: "users.resetPasswordDeactivated" };
      }
      if (error.status === 400) {
        return { errorKey: "users.resetPasswordNotLinked" };
      }
      if (error.status === 502) {
        return { errorKey: "users.resetPasswordKeycloakUnreachable" };
      }
      return apiErrorState(error);
    }
    return mutationError(error);
  }
}

export async function deleteUserAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runRedirect(async (token) => {
    await deleteUser(token, id);
    return "/users";
  }, canManageUsers);
}

function roleIdsFromForm(formData: FormData) {
  return [
    ...new Set(
      formData
        .getAll("roleIds")
        .flatMap((item) => String(item).split(/[\s,]+/))
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export async function assignRolesAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  const roleIds = roleIdsFromForm(formData);
  if (roleIds.length === 0) {
    return { errorKey: "validation.requiredRoleIds" };
  }
  return runMutation(`/users/${id}`, (token) =>
    assignUserRoles(token, id, {
      roleIds,
      organizationId: String(formData.get("organizationId") ?? "").trim() || undefined,
    }),
  { authorize: canManageUsers, okKey: "toast.userRoleAssigned" });
}

export async function replaceUserRoleAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  const roleIds = roleIdsFromForm(formData);
  if (roleIds.length === 0) {
    return { errorKey: "validation.requiredRoleIds" };
  }
  const previousRoleId = String(formData.get("previousRoleId") ?? "").trim();
  const organizationId =
    String(formData.get("organizationId") ?? "").trim() || undefined;

  return runMutation(`/users/${id}`, async (token) => {
    if (previousRoleId) {
      await removeUserRole(token, id, previousRoleId);
    }
    return assignUserRoles(token, id, { roleIds, organizationId });
  }, { authorize: canManageUsers, okKey: "toast.userRoleUpdated" });
}

export async function removeRoleAction(
  id: string,
  roleId: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runMutation(`/users/${id}`, (token) =>
    removeUserRole(token, id, roleId),
  { authorize: canManageUsers, okKey: "toast.userRoleRemoved" });
}

export async function revokeSessionsAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runMutation(`/users/${id}`, (token) => revokeUserSessions(token, id), {
    okKey: "toast.sessionsRevoked",
    authorize: canManageUsers,

  });
}

export async function unlockUserLoginAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  return runMutation(`/users/${id}`, (token) => unlockUserLogin(token, id), {
    okKey: "toast.userLoginUnlocked",
    authorize: canManageUsers,

  });
}

export async function linkKeycloakIdentityAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await requireUserManager();
  if (isActionState(auth)) return auth;
  try {
    await withAccessToken((token) => linkKeycloakUser(token, id), { persist: true });
    revalidatePath(`/users/${id}`);
    return { ok: true, okKey: "toast.userIdentityLinked" };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 400) {
        return { errorKey: "users.linkIdentityNotFound" };
      }
      if (error.status === 409) {
        return { errorKey: "users.linkIdentityConflict" };
      }
      return apiErrorState(error);
    }
    return mutationError(error);
  }
}

export async function loadCreateUserOrganizations(): Promise<
  QueryResult<Organization[]>
> {
  return query((token) => listOrganizationsForScopePicker(token));
}
