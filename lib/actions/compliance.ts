"use server";

import {
  acknowledgeAlert,
  assignCase,
  closeCase,
  escalateAlert,
  resolveCase,
} from "@/lib/api/compliance";
import { runMutation, type ActionState } from "@/lib/actions/state";

export async function acknowledgeAlertAction(
  id: string,
  _prev: ActionState,
  _form: FormData,
) {
  return runMutation("/compliance", (token) => acknowledgeAlert(token, id));
}

export async function escalateAlertAction(
  id: string,
  _prev: ActionState,
  _form: FormData,
) {
  return runMutation(["/compliance", "/compliance/cases"], (token) =>
    escalateAlert(token, id),
  );
}

export async function assignCaseAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation("/compliance/cases", (token) =>
    assignCase(token, id, String(formData.get("officerUserId") ?? "")),
  );
}

export async function resolveCaseAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation("/compliance/cases", (token) =>
    resolveCase(token, id, String(formData.get("resolution") ?? "")),
  );
}

export async function closeCaseAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation("/compliance/cases", (token) =>
    closeCase(token, id, String(formData.get("reason") ?? "") || undefined),
  );
}
