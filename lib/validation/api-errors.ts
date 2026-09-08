import { ApiError } from "@/lib/api/client";

export function flattenApiErrorDetails(details: unknown): string[] {
  if (details == null) return [];
  if (Array.isArray(details)) {
    return details.flatMap((item) => {
      if (typeof item === "string") {
        const trimmed = item.trim();
        return trimmed ? [trimmed] : [];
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
          if (!message) return [];
          return field ? [`${field}: ${message}`] : [message];
        }
        return Object.entries(record).flatMap(([key, value]) => {
          if (typeof value === "string" && value.trim()) {
            return [`${key}: ${value}`];
          }
          return flattenApiErrorDetails(value);
        });
      }
      const text = String(item).trim();
      return text ? [text] : [];
    });
  }
  if (typeof details === "object") {
    const record = details as Record<string, unknown>;
    if (Array.isArray(record.errors)) {
      return flattenApiErrorDetails(record.errors);
    }
    return Object.entries(record).flatMap(([key, value]) => {
      if (Array.isArray(value)) {
        return value.flatMap((entry) => {
          if (typeof entry === "string" && entry.trim()) {
            return [`${key}: ${entry}`];
          }
          return flattenApiErrorDetails(entry);
        });
      }
      if (typeof value === "string" && value.trim()) {
        return [`${key}: ${value}`];
      }
      return [];
    });
  }
  const text = String(details).trim();
  return text ? [text] : [];
}

export function apiErrorState(error: ApiError) {
  const errorDetails = flattenApiErrorDetails(error.details);
  return {
    error: error.message,
    errorDetails: errorDetails.length ? errorDetails : undefined,
  };
}
