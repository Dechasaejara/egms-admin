"use server";

import { hasAdminSystem } from "@/lib/auth/permissions";
import { FEATURE_FLAG_STATUSES, RECORD_STATUSES } from "@/lib/api/types";
import {
  cancelReportJob,
  createAdminPermission,
  createAdminReference,
  createAdminRole,
  deleteAdminRole,
  rollbackSystemConfig,
  setRegionStatus,
  setPortStatus,
  updateAdminReference,
  updateAdminRole,
  upsertExternalCredentials,
  upsertExternalSystem,
  upsertFeatureFlag,
  setFeatureFlagStatus,
  importAdminReference,
  upsertJobSchedule,
  upsertNotificationTemplate,
  getSystemConfig,
  upsertSystemConfig,
  upsertWorkflow,
} from "@/lib/api/admin";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import {
  apiResourceToSlug,
  referenceDetailPath,
  referenceRevalidatePaths,
} from "@/features/reference/reference-resources";
import { buildFeatureFlagTargeting } from "@/features/feature-flags/feature-flag-form";
import { buildReferenceImportRow } from "@/features/reference/reference-form";
import { buildWorkflowDefinition } from "@/features/workflows/workflow-form";
import { requireAll } from "@/lib/validation/form-data";
import { organizationalRoleAllowed } from "@/lib/admin-roles";
import { parseSystemConfigValueFromForm } from "@/lib/validation/system-config";
import { businessStampOrderValueForPut } from "@/features/system-config/system-config";

function isRecordStatus(value: string): value is (typeof RECORD_STATUSES)[number] {
  return (RECORD_STATUSES as readonly string[]).includes(value);
}

function isFeatureFlagStatus(
  value: string,
): value is (typeof FEATURE_FLAG_STATUSES)[number] {
  return (FEATURE_FLAG_STATUSES as readonly string[]).includes(value);
}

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
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
  ]);
  if (required) return required;

  const code = text(formData, "code");
  const isOrganizational = formData.get("isOrganizational") === "on";
  if (isOrganizational && !organizationalRoleAllowed(code)) {
    return { errorKey: "admin.organizationalBlocked" };
  }

  const input = {
    code,
    name: text(formData, "name"),
    description: optionalText(formData, "description"),
    permissionIds: ids(formData, "permissionIds"),
    isOrganizational,
  };
  if (formData.get("_modal") === "1") {
    return runMutation("/roles", (token) => createAdminRole(token, input), {
      okKey: "toast.roleCreated",
      authorize: hasAdminSystem,

    });
  }
  return runRedirect(async (token) => {
    const role = await createAdminRole(token, input);
    return `/roles/${role.id}`;
  }, hasAdminSystem);
}

export async function updateRoleAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const code = text(formData, "code");
  const isOrganizational = formData.get("isOrganizational") === "on";
  if (code && isOrganizational && !organizationalRoleAllowed(code)) {
    return { errorKey: "admin.organizationalBlocked" };
  }

  return runMutation(
    `/roles/${id}`,
    (token) =>
      updateAdminRole(token, id, {
        name: optionalText(formData, "name"),
        description: optionalText(formData, "description"),
        permissionIds: ids(formData, "permissionIds"),
        isOrganizational: code && !organizationalRoleAllowed(code) ? false : isOrganizational,
      }),
    formData.get("_modal") === "1"
      ? { authorize: hasAdminSystem, layout: true, okKey: "toast.roleUpdated" }
      : { authorize: hasAdminSystem, okKey: "toast.roleUpdated" });
}

export async function deleteRoleAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/roles", (token) => deleteAdminRole(token, id), {
    okKey: "toast.roleDeleted",
    authorize: hasAdminSystem,

  });
}

export async function createPermissionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
    { name: "resource", errorKey: "validation.requiredResource" },
    { name: "action", errorKey: "validation.requiredAction" },
  ]);
  if (required) return required;

  return runMutation(["/permissions", "/roles"], (token) =>
    createAdminPermission(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      resource: text(formData, "resource"),
      action: text(formData, "action"),
      description: optionalText(formData, "description"),
      isSensitive: formData.get("isSensitive") === "on",
    }),
  { authorize: hasAdminSystem, okKey: "toast.permissionCreated" });
}

export async function createReferenceAction(
  resource:
    | "regions"
    | "zones"
    | "woredas"
    | "kebeles"
    | "goods-categories"
    | "units-of-measure"
    | "languages"
    | "ports",
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
  ]);
  if (required) return required;
  if (resource === "languages") {
    const nameRequired = requireAll(formData, [
      { name: "name", errorKey: "validation.requiredName" },
    ]);
    if (nameRequired) return nameRequired;
  } else {
    const namesRequired = requireAll(formData, [
      { name: "nameEn", errorKey: "validation.requiredNameEn" },
      { name: "nameAm", errorKey: "validation.requiredNameAm" },
    ]);
    if (namesRequired) return namesRequired;
  }
  if (resource === "zones") {
    const regionRequired = requireAll(formData, [
      { name: "regionId", errorKey: "common.selectRegion" },
    ]);
    if (regionRequired) return regionRequired;
  }
  if (resource === "woredas") {
    const zoneRequired = requireAll(formData, [
      { name: "zoneId", errorKey: "common.selectZone" },
    ]);
    if (zoneRequired) return zoneRequired;
  }
  if (resource === "kebeles") {
    const woredaRequired = requireAll(formData, [
      { name: "woredaId", errorKey: "common.selectWoreda" },
    ]);
    if (woredaRequired) return woredaRequired;
  }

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
  const slug = apiResourceToSlug(resource);
  const paths = slug ? referenceRevalidatePaths(slug) : ["/reference"];
  if (resource === "goods-categories") paths.push("/categories");
  if (resource === "zones" && body.regionId) {
    paths.push(referenceDetailPath("regions", String(body.regionId)));
  }
  if (resource === "woredas" && body.zoneId) {
    paths.push(referenceDetailPath("zones", String(body.zoneId)));
  }
  if (resource === "kebeles" && body.woredaId) {
    paths.push(referenceDetailPath("woredas", String(body.woredaId)));
  }
  return runMutation(
    paths,
    (token) => createAdminReference(token, resource, body),
    formData.get("_modal") === "1"
      ? { authorize: hasAdminSystem, layout: true, okKey: "toast.referenceSaved" }
      : { authorize: hasAdminSystem, okKey: "toast.referenceSaved" });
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
    | "languages"
    | "ports",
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
  const slug = apiResourceToSlug(resource);
  const paths = slug ? referenceRevalidatePaths(slug, id) : ["/reference"];
  if (resource === "goods-categories") paths.push("/categories", `/categories/${id}`);
  return runMutation(
    paths,
    (token) => updateAdminReference(token, resource, id, body),
    formData.get("_modal") === "1"
      ? { authorize: hasAdminSystem, layout: true, okKey: "toast.referenceSaved" }
      : { authorize: hasAdminSystem, okKey: "toast.referenceSaved" });
}

export async function setRegionStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const status = text(formData, "status") || "INACTIVE";
  if (!isRecordStatus(status)) return { errorKey: "validation.requiredStatus" };
  return runMutation(referenceRevalidatePaths("regions"), (token) =>
    setRegionStatus(token, text(formData, "id") || id, status),
  { authorize: hasAdminSystem, okKey: "toast.referenceSaved" });
}

export async function setPortStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const status = text(formData, "status") || "INACTIVE";
  if (!isRecordStatus(status)) return { errorKey: "validation.requiredStatus" };
  return runMutation(referenceRevalidatePaths("ports"), (token) =>
    setPortStatus(token, text(formData, "id") || id, status),
  { authorize: hasAdminSystem, okKey: "toast.referenceSaved" });
}

export async function upsertFeatureFlagAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "key", errorKey: "validation.requiredKey" },
    { name: "status", errorKey: "validation.requiredStatus" },
  ]);
  if (required) return required;
  const flagStatus = text(formData, "status");
  if (!isFeatureFlagStatus(flagStatus)) return { errorKey: "validation.requiredStatus" };

  return runMutation("/feature-flags", (token) =>
    upsertFeatureFlag(token, {
      key: text(formData, "key"),
      status: flagStatus,
      rolloutPercent: optionalNumber(formData, "rolloutPercent") ?? 0,
      environment: optionalText(formData, "environment") ?? "default",
      targetingRules: buildFeatureFlagTargeting(formData),
    }),
  { authorize: hasAdminSystem, okKey: "toast.featureFlagUpdated" });
}

export async function setFeatureFlagStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "status", errorKey: "validation.requiredStatus" },
  ]);
  if (required) return required;
  const flagStatus = text(formData, "status");
  if (!isFeatureFlagStatus(flagStatus)) return { errorKey: "validation.requiredStatus" };

  return runMutation("/feature-flags", (token) =>
    setFeatureFlagStatus(token, id, flagStatus),
  { authorize: hasAdminSystem, okKey: "toast.featureFlagUpdated" });
}

export async function importReferenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "resource", errorKey: "admin.importResourceRequired" },
  ]);
  if (required) return required;

  const resource = text(formData, "resource");
  const built = buildReferenceImportRow(resource, formData);
  if (!("success" in built)) return built;

  const paths =
    resource === "goods-category"
      ? [...referenceRevalidatePaths("categories"), "/categories"]
      : resource === "unit-of-measure"
        ? referenceRevalidatePaths("units")
        : resource === "language"
          ? referenceRevalidatePaths("languages")
          : referenceRevalidatePaths("regions");

  return runMutation(paths, (token) =>
    importAdminReference(token, { resource, rows: [built.row] }),
  formData.get("_modal") === "1"
    ? { authorize: hasAdminSystem, layout: true, okKey: "toast.referenceImported" }
    : { authorize: hasAdminSystem, okKey: "toast.referenceImported" });
}

export async function updateStampAutoGenerateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const enabled = formData.get("autoGenerateEnabled") === "on";
  const policyId = text(formData, "autoGenerateSerializationRuleId");
  if (enabled && !policyId) {
    return { errorKey: "uid.autoGeneratePolicyRequired" };
  }

  return runMutation(
    ["/stamps/batches", "/system-config/business.stampOrder"],
    async (token) => {
      const current = await getSystemConfig(token, "business.stampOrder");
      const value = businessStampOrderValueForPut(current.value, {
        autoGenerateEnabled: enabled,
        ...(enabled ? { autoGenerateSerializationRuleId: policyId } : {}),
      });
      return upsertSystemConfig(token, {
        key: "business.stampOrder",
        environment: current.environment ?? "default",
        description: current.description,
        isSensitive: current.isSensitive,
        value,
      });
    },
    { authorize: hasAdminSystem, okKey: "toast.systemConfigUpdated" });
}

export async function upsertConfigAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "key", errorKey: "validation.requiredKey" },
  ]);
  if (required) return required;

  const key = text(formData, "key");
  const skipValue = formData.get("skipValue") === "1";
  let value: unknown | undefined;

  if (!skipValue) {
    const parsed = parseSystemConfigValueFromForm(formData, key);
    if (!("success" in parsed)) return parsed;
    value = parsed.value;
  }

  const input = {
    key,
    environment: optionalText(formData, "environment") ?? "default",
    description: optionalText(formData, "description"),
    isSensitive: formData.get("isSensitive") === "on",
    ...(value !== undefined ? { value } : {}),
  };

  if (formData.get("_modal") === "1") {
    return runMutation("/system-config", (token) => upsertSystemConfig(token, input), {
      layout: true,
      okKey: "toast.systemConfigCreated",
      authorize: hasAdminSystem,

    });
  }

  return runMutation(["/system-config", `/system-config/${key}`], (token) =>
    upsertSystemConfig(token, input),
  { authorize: hasAdminSystem, okKey: "toast.systemConfigUpdated" });
}

export async function rollbackConfigAction(
  key: string,
  version: number,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/system-config", `/system-config/${key}`], (token) =>
    rollbackSystemConfig(token, key, version),
  { authorize: hasAdminSystem, okKey: "toast.systemConfigUpdated" });
}

export async function upsertWorkflowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
    { name: "entityType", errorKey: "validation.requiredEntityType" },
  ]);
  if (required) return required;

  return runMutation("/workflows", (token) =>
    upsertWorkflow(token, {
      code: text(formData, "code"),
      name: text(formData, "name"),
      entityType: text(formData, "entityType"),
      definition: buildWorkflowDefinition(formData),
      isActive: formData.get("isActive") === "on",
    }),
  { authorize: hasAdminSystem, okKey: "toast.workflowSaved" });
}

export async function upsertJobScheduleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "jobCode", errorKey: "validation.requiredCode" },
    { name: "cron", errorKey: "validation.requiredCron" },
  ]);
  if (required) return required;

  return runMutation("/jobs", (token) =>
    upsertJobSchedule(token, {
      jobCode: text(formData, "jobCode"),
      cron: text(formData, "cron"),
      timezone: optionalText(formData, "timezone") ?? "Africa/Addis_Ababa",
      enabled: formData.get("enabled") === "on",
    }),
  { authorize: hasAdminSystem, okKey: "toast.jobScheduled" });
}

export async function cancelReportJobAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation("/jobs", (token) => cancelReportJob(token, id), {
    okKey: "toast.jobCancelled",
    authorize: hasAdminSystem,

  });
}

export async function upsertProviderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
    { name: "type", errorKey: "validation.requiredType" },
  ]);
  if (required) return required;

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
  { authorize: hasAdminSystem, okKey: "toast.providerSaved" });
}

export async function upsertProviderCredentialAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "credentialType", errorKey: "validation.requiredType" },
    { name: "secretRef", errorKey: "validation.requiredSecretRef" },
  ]);
  if (required) return required;

  return runMutation("/providers", (token) =>
    upsertExternalCredentials(token, id, {
      credentialType: text(formData, "credentialType"),
      secretRef: text(formData, "secretRef"),
      active: formData.get("active") === "on",
      validFrom: optionalDate(formData, "validFrom"),
      validTo: optionalDate(formData, "validTo"),
    }),
  { authorize: hasAdminSystem, okKey: "toast.providerSaved" });
}

export async function upsertTemplateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
    { name: "channel", errorKey: "validation.requiredChannel" },
    { name: "languageId", errorKey: "validation.requiredLanguage" },
    { name: "body", errorKey: "validation.requiredBody" },
  ]);
  if (required) return required;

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
  { authorize: hasAdminSystem, okKey: "toast.templateSaved" });
}
