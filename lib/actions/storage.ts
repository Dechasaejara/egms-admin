"use server";

import {
  completeStorageUpload,
  initStorageUpload,
  type StorageResourceType,
} from "@/lib/api/storage";
import { denyUnauthorizedMutation, mutationError, type ActionState } from "@/lib/actions/state";
import { canAccessAdminPortal } from "@/lib/auth/permissions";
import { withAccessToken } from "@/lib/dal";
import { requireAll, textField } from "@/lib/validation/form-data";

export async function initStorageUploadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<
  ActionState & {
    init?: Awaited<ReturnType<typeof initStorageUpload>>;
  }
> {
  const denied = await denyUnauthorizedMutation(canAccessAdminPortal);
  if (denied) return denied;
  const required = requireAll(formData, [
    { name: "organizationId", errorKey: "common.selectOrganization" },
    { name: "resourceType", errorKey: "storage.resourceTypeRequired" },
    { name: "fileName", errorKey: "storage.fileNameRequired" },
    { name: "contentType", errorKey: "storage.contentTypeRequired" },
    { name: "contentLength", errorKey: "storage.contentLengthRequired" },
  ]);
  if (required) return required;

  const organizationId = textField(formData, "organizationId");
  const resourceType = textField(formData, "resourceType") as StorageResourceType;
  const resourceId = textField(formData, "resourceId") || undefined;
  const fileName = textField(formData, "fileName");
  const contentType = textField(formData, "contentType");
  const contentLength = Number(formData.get("contentLength"));

  try {
    const init = await withAccessToken((token) =>
      initStorageUpload(token, {
        organizationId,
        resourceType,
        resourceId,
        fileName,
        contentType,
        contentLength,
      }),
    );
    return { ok: true, init };
  } catch (error) {
    return mutationError(error);
  }
}

export async function completeStorageUploadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { objectId?: string }> {
  const denied = await denyUnauthorizedMutation(canAccessAdminPortal);
  if (denied) return denied;
  const objectId = textField(formData, "objectId");
  if (!objectId) return { errorKey: "storage.objectIdRequired" };

  try {
    await withAccessToken((token) => completeStorageUpload(token, objectId));
    return { ok: true, objectId };
  } catch (error) {
    return mutationError(error);
  }
}
