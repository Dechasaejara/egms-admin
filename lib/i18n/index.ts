import { statusKey, titleCase, licenseTypeValue } from "@/lib/format";
import type { LicenseType } from "@/lib/api/types";
import { GATEWAY_NETWORK_CODES } from "@/lib/api/gateway-error-codes";
import { isInternalErrorMessage } from "@/lib/api/error-envelope";
import type { ApiErrorMeta } from "@/lib/validation/api-errors";
import { am } from "@/lib/i18n/am";
import { en, type Messages } from "@/lib/i18n/en";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";

const dictionaries: Record<Locale, Messages> = { en, am };

type NestedKey<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends string
        ? `${Prefix}${K}`
        : NestedKey<T[K], `${Prefix}${K}.`>;
    }[keyof T & string]
  : never;

export type MessageKey = NestedKey<Messages>;

function lookup(messages: Messages, key: string): string | undefined {
  let current: unknown = messages;
  for (const part of key.split(".")) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

export function t(
  locale: Locale,
  key: MessageKey | string,
  vars?: Record<string, string | number>,
) {
  const raw =
    lookup(dictionaries[locale], key) ??
    lookup(dictionaries[DEFAULT_LOCALE], key) ??
    key;
  if (!vars) return raw;
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    raw,
  );
}

export function licenseTypeLabel(locale: Locale, type: LicenseType | string) {
  const code = licenseTypeValue(type);
  if (!code) return "—";
  const key = `licenses.types.${code}`;
  const translated =
    lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
  if (translated) return translated;
  if (typeof type === "object") {
    const nameEn = type.nameEn ?? type.labelEn ?? type.name ?? "";
    const nameAm = type.nameAm ?? type.labelAm;
    const primary = locale === "am" ? nameAm || nameEn : nameEn || nameAm;
    if (primary) return primary;
  }
  return titleCase(code);
}

export function statusLabel(locale: Locale, status?: string | null) {
  if (!status) return "—";
  const key = `status.${statusKey(status)}`;
  const translated =
    lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
  return translated ?? titleCase(status);
}

export function apiErrorLabel(locale: Locale, code?: string | null) {
  if (!code) return undefined;
  const key = `apiError.${code}`;
  const translated =
    lookup(dictionaries[locale], key) ??
    lookup(dictionaries[DEFAULT_LOCALE], key);
  return translated && translated !== key ? translated : undefined;
}

function resolveActionSummary(
  locale: Locale,
  state: {
    error?: string;
    errorKey?: string;
    errorCode?: string;
  },
) {
  if (state.errorKey) return t(locale, state.errorKey);
  if (state.error && !isInternalErrorMessage(state.error)) {
    return state.error;
  }
  const codeLabel = apiErrorLabel(locale, state.errorCode);
  if (codeLabel) return codeLabel;
  if (state.errorCode) return t(locale, "apiError.generic");
  return undefined;
}

function formatApiErrorMeta(locale: Locale, meta?: ApiErrorMeta): string[] {
  if (!meta) return [];
  const lines: string[] = [];
  if (meta.policyCode) {
    lines.push(
      meta.policyVersion
        ? t(locale, "apiError.policyRef", {
            code: meta.policyCode,
            version: meta.policyVersion,
          })
        : t(locale, "apiError.policyRefCode", { code: meta.policyCode }),
    );
  }
  const uid = meta.conflictingUid ?? meta.exampleUid;
  if (uid) {
    lines.push(
      t(locale, meta.conflictingUid ? "apiError.conflictingUid" : "apiError.exampleUid", {
        uid,
      }),
    );
  }
  if (meta.suggestedAction) lines.push(meta.suggestedAction);
  return lines;
}

export function actionError(
  locale: Locale,
  state: {
    error?: string;
    errorKey?: string;
    errorCode?: string;
    errorDetails?: string[];
  },
) {
  const summary = resolveActionSummary(locale, state);
  if (!summary) return undefined;
  const details = actionErrorDetails(locale, state);
  if (!details.length) return summary;
  if (details.length === 1) return `${summary}: ${details[0]}`;
  return summary;
}

export function actionErrorDetails(
  locale: Locale,
  state: {
    errorDetails?: string[];
    errorMeta?: ApiErrorMeta;
  },
): string[] {
  const metaDetails = formatApiErrorMeta(locale, state.errorMeta);
  const fieldDetails = state.errorDetails?.filter(Boolean) ?? [];
  const merged = [...metaDetails, ...fieldDetails];
  return [...new Set(merged)];
}

function isRateLimitBoilerplate(message: string) {
  return (
    /too many requests/i.test(message) || /throttlerexception/i.test(message)
  );
}

function isRawGatewayTransportMessage(message: string) {
  return (
    /timed out connecting to/i.test(message) ||
    /connection refused/i.test(message) ||
    /network error \(/i.test(message) ||
    /host not found for/i.test(message) ||
    /tls certificate verification failed for/i.test(message)
  );
}

export function queryFailureTechnicalLines(error: {
  message: string;
  code: string;
  status?: number;
  details?: string[];
  correlationId?: string;
  traceId?: string;
}): string[] {
  const lines: string[] = [];
  const showTransport =
    GATEWAY_NETWORK_CODES.has(error.code) ||
    error.status === 503 ||
    isRawGatewayTransportMessage(error.message);
  if (
    showTransport &&
    error.message &&
    error.message !== error.code &&
    !isInternalErrorMessage(error.message)
  ) {
    lines.push(error.message);
  }
  if (error.code && error.code !== "UNKNOWN") {
    lines.push(`Code: ${error.code}`);
  }
  if (error.status) lines.push(`HTTP ${error.status}`);
  if (error.correlationId) lines.push(`Correlation: ${error.correlationId}`);
  if (error.traceId) lines.push(`Trace: ${error.traceId}`);
  if (error.details?.length) {
    for (const detail of error.details) {
      if (detail.trim() && !lines.includes(detail)) lines.push(detail);
    }
  }
  return lines;
}

export function queryFailureMessage(
  locale: Locale,
  error: { message: string; code: string; status?: number; details?: string[] },
) {
  if (GATEWAY_NETWORK_CODES.has(error.code) || (error.status === 503 && error.code)) {
    const codeLabel = apiErrorLabel(locale, error.code);
    if (codeLabel) return codeLabel;
    return t(locale, "apiError.GATEWAY_UNAVAILABLE");
  }
  if (error.message && isRawGatewayTransportMessage(error.message)) {
    return t(locale, "error.gatewayBody");
  }

  const rateLimited =
    error.status === 429 ||
    error.code === "TOO_MANY_REQUESTS" ||
    error.code === "THROTTLER_EXCEPTION" ||
    (Boolean(error.message) &&
      !isInternalErrorMessage(error.message) &&
      isRateLimitBoilerplate(error.message));

  if (rateLimited) {
    const specific =
      error.message &&
      error.message !== error.code &&
      !isInternalErrorMessage(error.message) &&
      !isRateLimitBoilerplate(error.message);
    const detail = error.details?.find(
      (line) => line.trim() && !isInternalErrorMessage(line),
    );
    if (specific) return error.message;
    if (detail) return detail;
    return t(locale, "apiError.TOO_MANY_REQUESTS");
  }
  if (
    error.message &&
    error.message !== error.code &&
    !isInternalErrorMessage(error.message)
  ) {
    return error.message;
  }
  const codeLabel = apiErrorLabel(locale, error.code);
  if (codeLabel) return codeLabel;
  if (error.message && !isInternalErrorMessage(error.message)) {
    return error.message;
  }
  return t(locale, "apiError.generic");
}

export function actionSuccess(
  locale: Locale,
  state: {
    ok?: boolean;
    okKey?: string;
    okVars?: Record<string, string | number>;
  },
) {
  if (!state.ok) return undefined;
  if (state.okKey) return t(locale, state.okKey, state.okVars);
  return undefined;
}

export { type Locale } from "@/lib/i18n/config";
