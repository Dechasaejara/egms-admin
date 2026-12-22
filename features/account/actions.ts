"use server";

import { canAccessAdminPortal } from "@/lib/auth/permissions";
import { patchProfile } from "@/features/auth/api";
import { resolveActionUser, isActionState } from "@/lib/actions/action-auth";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { textField } from "@/lib/validation/form-data";

export async function updateAccountProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;

  const phone = textField(formData, "phone").trim();
  const middleName = textField(formData, "middleName").trim();
  const preferredLanguageId = textField(formData, "preferredLanguageId").trim();

  return runMutation(
    ["/account", "/"],
    (token) =>
      patchProfile(token, {
        phone: phone || undefined,
        middleName: middleName || undefined,
        preferredLanguageId: preferredLanguageId || undefined,
      }),
    { authorize: canAccessAdminPortal, layout: true, okKey: "account.profileSaved" });
}