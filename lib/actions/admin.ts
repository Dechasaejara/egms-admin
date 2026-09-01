"use server";

import {
  cancelReportJob,
  createAdminPermission,
  createAdminReference,
  createAdminRole,
  deleteAdminRole,
  importAdminReference,
  rollbackSystemConfig,
  setRegionStatus,
  updateAdminReference,
  updateAdminRole,
  upsertExternalCredentials,
  upsertExternalSystem,
  upsertFeatureFlag,
  upsertJobSchedule,
  upsertNotificationTemplate,
  upsertSystemConfig,
  upsertWorkflow,
} from "@/lib/api/admin";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function optionalText(formData: FormData, name: string) {
  return text(formData, name) || undefined;
}

function optionalNumber(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function optionalDate(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function parseJson(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
}

function ids(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .map((item) => String(item).trim())
    .filter(Boolean);
}

export async function createRoleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const input = {
    code: text(formData, "code"),
    name: text(formData, "name"),
    description: optionalText(formData, "description"),
    permissionIds: ids(formData, "permissionIds"),
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/roles", (token) => createAdminRole(token, input));
  }
  return runRedirect(async (token) => {
    const role = await createAdminRole(token, input);
    return `/roles/${role.id}`;
  });
}

export async function updateRoleAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation(
    `/roles/${id}`,
    (token) =>
      updateAdminRole(token, id, {
        name: optionalText(formData, "name"),
        description: optionalText(formData, "description"),
        permissionIds: ids(formData, "permissionIds"),
      }),
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function deleteRoleAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/roles", (token) => deleteAdminRole(token, id));
}

export async function createPermissionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/roles", (token) =>
    createAdminPermission(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      resource: text(formData, "resource"),
      action: text(formData, "action"),
      description: optionalText(formData, "description"),
      isSensitive: formData.get("isSensitive") === "on",
    }),
  );
}

export async function createReferenceAction(
  resource:
    | "regions"
    | "zones"
    | "woredas"
    | "kebeles"
    | "goods-categories"
    | "units-of-measure"
    | "languages",
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const body: Record<string, unknown> = {
    code: text(formData, "code"),
    status: optionalText(formData, "status") ?? "ACTIVE",
    effectiveFrom: optionalDate(formData, "effectiveFrom"),
    effectiveTo: optionalDate(formData, "effectiveTo"),
  };
  if (resource === "languages") {
    body.name = text(formData, "name");
    body.nativeName = optionalText(formData, "nativeName");
    body.isPublic = formData.get("isPublic") === "on";
  } else {
    body.nameEn = text(formData, "nameEn");
    body.nameAm = text(formData, "nameAm");
  }
  if (resource === "zones") body.regionId = text(formData, "regionId");
  if (resource === "woredas") body.zoneId = text(formData, "zoneId");
  if (resource === "kebeles") body.woredaId = text(formData, "woredaId");
  if (resource === "goods-categories") {
    body.parentId = optionalText(formData, "parentId");
    body.isExciseable = formData.get("isExciseable") === "on";
    body.descriptionEn = optionalText(formData, "descriptionEn");
    body.descriptionAm = optionalText(formData, "descriptionAm");
  }
  if (resource === "units-of-measure") {
    body.symbol = optionalText(formData, "symbol");
    body.decimalScale = optionalNumber(formData, "decimalScale");
  }
  return runMutation(
    ["/reference", "/categories"],
    (token) => createAdminReference(token, resource, body),
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function updateReferenceAction(
  resource:
    | "regions"
    | "zones"
    | "woredas"
    | "kebeles"
    | "goods-categories"
    | "marking-types"
    | "units-of-measure"
    | "languages",
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const body: Record<string, unknown> = {
    status: optionalText(formData, "status"),
    effectiveFrom: optionalDate(formData, "effectiveFrom"),
    effectiveTo: optionalDate(formData, "effectiveTo"),
  };
  if (resource === "languages") {
    body.name = optionalText(formData, "name");
    body.nativeName = optionalText(formData, "nativeName");
  } else {
    body.nameEn = optionalText(formData, "nameEn");
    body.nameAm = optionalText(formData, "nameAm");
  }
  if (resource === "units-of-measure") {
    body.symbol = optionalText(formData, "symbol");
    body.decimalScale = optionalNumber(formData, "decimalScale");
  }
  if (resource === "goods-categories" || resource === "marking-types") {
    body.descriptionEn = optionalText(formData, "descriptionEn");
    body.descriptionAm = optionalText(formData, "descriptionAm");
  }
  return runMutation(
    ["/reference", "/categories", `/categories/${id}`],
    (token) => updateAdminReference(token, resource, id, body),
    formData.get("_modal") === "1" ? { layout: true } : undefined,
  );
}

export async function setRegionStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/reference", (token) =>
    setRegionStatus(
      token,
      text(formData, "id") || id,
      text(formData, "status") || "INACTIVE",
    ),
  );
}

export async function importReferenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseJson(text(formData, "rowsJson") || "[]");
  if (!parsed.ok || !Array.isArray(parsed.value)) {
    return { errorKey: "admin.invalidJson" };
  }
  return runMutation("/reference", (token) =>
    importAdminReference(token, {
      resource: text(formData, "resource"),
      rows: parsed.value as unknown[],
    }),
  );
}

export async function upsertFeatureFlagAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rulesRaw = text(formData, "targetingRules");
  let targetingRules: Record<string, unknown> | undefined;
  if (rulesRaw) {
    const parsed = parseJson(rulesRaw);
    if (!parsed.ok || typeof parsed.value !== "object" || parsed.value === null) {
      return { errorKey: "admin.invalidJson" };
    }
    targetingRules = parsed.value as Record<string, unknown>;
  }
  return runMutation("/feature-flags", (token) =>
    upsertFeatureFlag(token, {
      key: text(formData, "key"),
      status: text(formData, "status"),
      rolloutPercent: optionalNumber(formData, "rolloutPercent") ?? 0,
      environment: optionalText(formData, "environment") ?? "default",
      targetingRules,
    }),
  );
}

export async function upsertConfigAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseJson(text(formData, "valueJson") || "{}");
  if (!parsed.ok || typeof parsed.value !== "object" || parsed.value === null) {
    return { errorKey: "admin.invalidJson" };
  }
  return runMutation("/system-config", (token) =>
    upsertSystemConfig(token, {
      key: text(formData, "key"),
      value: parsed.value,
      environment: optionalText(formData, "environment") ?? "default",
      description: optionalText(formData, "description"),
      isSensitive: formData.get("isSensitive") === "on",
    }),
  );
}

export async function rollbackConfigAction(
  key: string,
  version: number,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/system-config", `/system-config/${key}`], (token) =>
    rollbackSystemConfig(token, key, version),
  );
}

export async function upsertWorkflowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseJson(text(formData, "definitionJson") || "{}");
  if (!parsed.ok || typeof parsed.value !== "object" || parsed.value === null) {
    return { errorKey: "admin.invalidJson" };
  }
  return runMutation("/workflows", (token) =>
    upsertWorkflow(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      entityType: text(formData, "entityType"),
      definition: parsed.value,
      isActive: formData.get("isActive") === "on",
    }),
  );
}

export async function upsertJobScheduleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/jobs", (token) =>
    upsertJobSchedule(token, {
      jobCode: text(formData, "jobCode"),
      cron: text(formData, "cron"),
      timezone: optionalText(formData, "timezone") ?? "Africa/Addis_Ababa",
      enabled: formData.get("enabled") === "on",
    }),
  );
}

export async function cancelReportJobAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/jobs", (token) => cancelReportJob(token, id));
}

export async function upsertProviderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/providers", (token) =>
    upsertExternalSystem(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      type: text(formData, "type"),
      baseUrl: optionalText(formData, "baseUrl"),
      enabled: formData.get("enabled") === "on",
      timeoutMs: optionalNumber(formData, "timeoutMs"),
      maxRetries: optionalNumber(formData, "maxRetries"),
    }),
  );
}

export async function upsertProviderCredentialAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/providers", (token) =>
    upsertExternalCredentials(token, id, {
      credentialType: text(formData, "credentialType"),
      secretRef: text(formData, "secretRef"),
      active: formData.get("active") === "on",
      validFrom: optionalDate(formData, "validFrom"),
      validTo: optionalDate(formData, "validTo"),
    }),
  );
}

export async function upsertTemplateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/templates", (token) =>
    upsertNotificationTemplate(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      channel: text(formData, "channel"),
      languageId: text(formData, "languageId"),
      subject: optionalText(formData, "subject"),
      body: text(formData, "body"),
      status: optionalText(formData, "status") ?? "ACTIVE",
    }),
  );
}
