"use server";

import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  createExciseTariff,
  updateExciseTariff,
} from "@/features/excise-tariffs/api";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import { requireAll, textField } from "@/lib/validation/form-data";

function optionalDate(formData: FormData, name: string) {
  const raw = textField(formData, name);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function numberField(formData: FormData, name: string) {
  const raw = textField(formData, name);
  const value = Number(raw);
  return Number.isFinite(value) ? value : NaN;
}

export async function createExciseTariffAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "goodsCategoryId", errorKey: "validation.requiredType" },
    { name: "rate", errorKey: "admin.exciseRateRequired" },
  ]);
  if (required) return required;

  const rate = numberField(formData, "rate");
  if (Number.isNaN(rate)) return { errorKey: "validation.invalidNumber" };

  const input = {
    goodsCategoryId: textField(formData, "goodsCategoryId"),
    rate,
    effectiveFrom: optionalDate(formData, "effectiveFrom"),
    effectiveTo: optionalDate(formData, "effectiveTo"),
    status: textField(formData, "status") || "ACTIVE",
  };

  if (formData.get("_modal") === "1") {
    return runMutation("/excise-tariffs", (token) => createExciseTariff(token, input), {
      okKey: "toast.exciseTariffCreated",
      authorize: hasAdminSystem,

    });
  }

  return runRedirect(async (token) => {
    const tariff = await createExciseTariff(token, input);
    return `/excise-tariffs/${tariff.id}`;
  }, hasAdminSystem);
}

export async function updateExciseTariffAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rateRaw = textField(formData, "rate");
  const rate = rateRaw ? numberField(formData, "rate") : undefined;
  if (rateRaw && Number.isNaN(rate)) return { errorKey: "validation.invalidNumber" };

  const input = {
    ...(rate !== undefined ? { rate } : {}),
    effectiveFrom: optionalDate(formData, "effectiveFrom"),
    effectiveTo: optionalDate(formData, "effectiveTo"),
    status: textField(formData, "status") || undefined,
  };

  return runMutation(
    [`/excise-tariffs`, `/excise-tariffs/${id}`],
    (token) => updateExciseTariff(token, id, input),
    formData.get("_modal") === "1"
      ? { authorize: hasAdminSystem, layout: true, okKey: "toast.exciseTariffUpdated" }
      : { authorize: hasAdminSystem, okKey: "toast.exciseTariffUpdated" });
}
