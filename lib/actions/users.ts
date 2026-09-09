"use server";

import {
  activateUser,
  assignUserRoles,
  createUser,
  deleteUser,
  removeUserRole,
  revokeUserSessions,
  suspendUser,
  unlockUserLogin,
  updateUser,
  type CreateUserInput,
} from "@/lib/api/users";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import {
  optionalTextField,
  requireAll,
  textField,
} from "@/lib/validation/form-data";

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "username", errorKey: "validation.requiredUsername" },
    { name: "email", errorKey: "validation.requiredEmail" },
    { name: "firstName", errorKey: "validation.requiredFirstName" },
    { name: "lastName", errorKey: "validation.requiredLastName" },
    { name: "userType", errorKey: "validation.requiredType" },
  ]);
  if (required) return required;

  const email = textField(formData, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { errorKey: "validation.invalidEmail" };
  }

  const input: CreateUserInput = {
    username: textField(formData, "username"),
    email,
    firstName: textField(formData, "firstName"),
    lastName: textField(formData, "lastName"),
    userType: textField(formData, "userType"),
    phone: optionalTextField(formData, "phone"),
    middleName: optionalTextField(formData, "middleName"),
    organizationId: optionalTextField(formData, "organizationId"),
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/users", (token) => createUser(token, input), {
      layout: true,
      okKey: "toast.userCreated",
    });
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
    formData.get("_modal") === "1"
      ? { layout: true, okKey: "toast.userUpdated" }
      : { okKey: "toast.userUpdated" },
  );
}

export async function activateUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/users/${id}`, (token) => activateUser(token, id), {
    okKey: "toast.userActivated",
  });
}

export async function suspendUserAction(
  id: string,
  _p: ActionState,
  _f: FormData,
) {
  return runMutation(`/users/${id}`, (token) => suspendUser(token, id), {
    okKey: "toast.userSuspended",
  });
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
  { okKey: "toast.userRoleAssigned" });
}

export async function removeRoleAction(
  id: string,
  roleId: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(`/users/${id}`, (token) =>
    removeUserRole(token, id, roleId),
  { okKey: "toast.userRoleRemoved" });
}

export async function revokeSessionsAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(`/users/${id}`, (token) => revokeUserSessions(token, id), {
    okKey: "toast.sessionsRevoked",
  });
}

export async function unlockUserLoginAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(`/users/${id}`, (token) => unlockUserLogin(token, id), {
    okKey: "toast.userLoginUnlocked",
  });
}
