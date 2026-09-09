import { ApiError } from "@/lib/api/client";
import {
  isInternalErrorMessage,
  sanitizeApiMessage,
} from "@/lib/api/error-envelope";

export type ApiErrorMeta = {
  suggestedAction?: string;
  conflictingUid?: string;
  exampleUid?: string;
  policyCode?: string;
  policyVersion?: string;
};

export function flattenApiErrorDetails(details: unknown): string[] {
  if (details == null) return [];
  if (Array.isArray(details)) {
    return details.flatMap((item) => {
      if (typeof item === "string") {
        const trimmed = item.trim();
        return trimmed && !isInternalErrorMessage(trimmed) ? [trimmed] : [];
      }
      if (typeof item === "object" && item !== null) {
        const record = item as Record<string, unknown>;
        if (typeof record.message === "string") {
          const field =
            typeof record.field === "string"
              ? record.field
              : typeof record.path === "string"
                ? record.path
                : undefined;
          const message = record.message.trim();
          if (!message || isInternalErrorMessage(message)) return [];
          return field ? [`${field}: ${message}`] : [message];
        }
        return Object.entries(record).flatMap(([key, value]) => {
          if (typeof value === "string" && value.trim()) {
            if (isInternalErrorMessage(value)) return [];
            return [`${key}: ${value}`];
          }
          return flattenApiErrorDetails(value);
        });
      }
      const text = String(item).trim();
      return text && !isInternalErrorMessage(text) ? [text] : [];
    });
  }
  if (typeof details === "object") {
    const record = details as Record<string, unknown>;
    if (Array.isArray(record.errors)) {
      return flattenApiErrorDetails(record.errors);
    }
    return Object.entries(record).flatMap(([key, value]) => {
      if (
        key === "suggestedAction" ||
        key === "conflictingUid" ||
        key === "exampleUid" ||
        key === "policyCode" ||
        key === "policyVersion"
      ) {
        return [];
      }
      if (Array.isArray(value)) {
        return value.flatMap((entry) => {
          if (typeof entry === "string" && entry.trim()) {
            if (isInternalErrorMessage(entry)) return [];
            return [`${key}: ${entry}`];
          }
          return flattenApiErrorDetails(entry);
        });
      }
      if (typeof value === "string" && value.trim()) {
        if (isInternalErrorMessage(value)) return [];
        return [`${key}: ${value}`];
      }
      return [];
    });
  }
  const text = String(details).trim();
  return text && !isInternalErrorMessage(text) ? [text] : [];
}

export function extractApiErrorMeta(details: unknown): ApiErrorMeta | undefined {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    return undefined;
  }
  const record = details as Record<string, unknown>;
  const meta: ApiErrorMeta = {};

  if (typeof record.suggestedAction === "string" && record.suggestedAction.trim()) {
    meta.suggestedAction = record.suggestedAction.trim();
  }
  if (typeof record.conflictingUid === "string" && record.conflictingUid.trim()) {
    meta.conflictingUid = record.conflictingUid.trim();
  }
  if (typeof record.exampleUid === "string" && record.exampleUid.trim()) {
    meta.exampleUid = record.exampleUid.trim();
  }
  if (typeof record.policyCode === "string" && record.policyCode.trim()) {
    meta.policyCode = record.policyCode.trim();
  }
  if (typeof record.policyVersion === "string" && record.policyVersion.trim()) {
    meta.policyVersion = record.policyVersion.trim();
  }

  return Object.keys(meta).length ? meta : undefined;
}

export function apiErrorState(error: ApiError): {
  error?: string;
  errorCode: string;
  errorMeta?: ApiErrorMeta;
  errorDetails?: string[];
  correlationId?: string;
  traceId?: string;
} {
  const errorMeta = extractApiErrorMeta(error.details);
  const errorDetails = flattenApiErrorDetails(error.details);
  const message = sanitizeApiMessage(error.message);

  return {
    error: message,
    errorCode: error.code,
    errorMeta,
    errorDetails: errorDetails.length ? errorDetails : undefined,
    correlationId: error.correlationId,
    traceId: error.traceId,
  };
}

export function resolveApiErrorMessage(error: ApiError): string {
  return sanitizeApiMessage(error.message) ?? "";
}
