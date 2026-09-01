"use server";

import {
  activateUser,
  assignUserRoles,
  createUser,
  deleteUser,
  removeUserRole,
  revokeUserSessions,
  suspendUser,
  updateUser,
  type CreateUserInput,
} from "@/lib/api/users";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const input: CreateUserInput = {
    username: String(formData.get("username") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    userType: String(formData.get("userType") ?? ""),
    phone: String(formData.get("phone") ?? "") || undefined,
    middleName: String(formData.get("middleName") ?? "") || undefined,
    organizationId: String(formData.get("organizationId") ?? "") || undefined,
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/users", (token) => createUser(token, input), { layout: true });
  }
  return runRedirect(async (token) => {
    const user = await createUser(token, input);
    return `/users/${user.id}`;
  });
}

export async function updateUserAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation(
    `/users/${id}`,
    (token) =>
      updateUser(token, id, {
        email: String(formData.get("email") ?? "") || undefined,
        firstName: String(formData.get("firstName") ?? "") || undefined,
        lastName: String(formData.get("lastName") ?? "") || undefined,
        phone: String(formData.get("phone") ?? "") || undefined,
        userType: String(formData.get("userType") ?? "") || undefined,
      }),
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function activateUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/users/${id}`, (token) => activateUser(token, id));
}

export async function suspendUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/users/${id}`, (token) => suspendUser(token, id));
}

export async function deleteUserAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runRedirect(async (token) => {
    await deleteUser(token, id);
    return "/users";
  });
}

export async function assignRolesAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const roleIds = formData
    .getAll("roleIds")
    .flatMap((item) => String(item).split(/[\s,]+/))
    .filter(Boolean);
  return runMutation(`/users/${id}`, (token) =>
    assignUserRoles(token, id, {
      roleIds,
      organizationId: String(formData.get("organizationId") ?? "").trim() || undefined,
    }),
  );
}

export async function removeRoleAction(
  id: string,
  roleId: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(`/users/${id}`, (token) =>
    removeUserRole(token, id, roleId),
  );
}

export async function revokeSessionsAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(`/users/${id}`, (token) => revokeUserSessions(token, id));
}
