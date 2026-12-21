import "server-only";
import type { ApiEnvelope, Paginated } from "@/lib/api/types";
import { readApiFailure } from "@/lib/api/error-envelope";
import { logApiRequest, stringifyJson } from "@/lib/api/debug";

import { getApiBaseUrl } from "@/lib/api/config";
import {
  isGatewayNetworkCode,
  isRetriableConnectFailure,
  networkErrorCodeFromCause,
  networkErrorMessageFromCause,
} from "@/lib/api/network-error";
import {
  isRateLimitResponse,
  normalizeRateLimitCode,
  retryAfterMs,
  sleep,
} from "@/lib/api/rate-limit";
import { isSignInCheckConflictFromParts } from "@/lib/auth/sign-in-check-conflict-parts";

const BASE_URL = getApiBaseUrl();

function defaultFetchTimeoutMs(timeoutMs?: number) {
  if (timeoutMs != null && timeoutMs > 0) return timeoutMs;
  const configured = Number(process.env.EGMS_API_FETCH_TIMEOUT_MS);
  if (Number.isFinite(configured) && configured > 0) return configured;
  return 8_000;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly traceId?: string;
  readonly correlationId?: string;
  readonly timestamp?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    traceId?: string,
    correlationId?: string,
    timestamp?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.traceId = traceId;
    this.correlationId = correlationId;
    this.timestamp = timestamp;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isGatewayUnreachable() {
    return isGatewayNetworkCode(this.code, this.status);
  }

  /** Wrong host/port or EGMS Nest routes not mounted (e.g. health OK but no `/auth/me`). */
  get isGatewayMisconfigured() {
    return this.status === 404 || this.code === "EGMS_ROUTES_MISSING";
  }

  get isEgmsRoutesMissing() {
    return this.code === "EGMS_ROUTES_MISSING";
  }

  get isGatewayError() {
    return this.isGatewayUnreachable || this.isGatewayMisconfigured;
  }

  get isRateLimited() {
    return isRateLimitResponse(this.status, this.code, this.message);
  }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  query?: Record<string, string | number | undefined | null>;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  idempotencyKey?: string;
  /** Whole-request timeout (ms). Used on login profile checks to fail faster than Undici defaults. */
  timeoutMs?: number;
  /** Override default GET/POST retry count (e.g. logout should not double a slow timeout). */
  maxAttempts?: number;
};

function readPayloadMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const message = (payload as { message?: unknown }).message;
  if (typeof message === "string") return message.trim();
  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .join(", ");
  }
  return "";
}

function normalizeGatewayQuery(query?: RequestOptions["query"]) {
  if (!query) return query;
  const { pageSize, limit, ...rest } = query;
  const resolvedLimit = limit ?? pageSize;
  return {
    ...rest,
    ...(resolvedLimit !== undefined && resolvedLimit !== null && resolvedLimit !== ""
      ? { limit: resolvedLimit }
      : {}),
  };
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${BASE_URL}${path}`);
  const normalized = normalizeGatewayQuery(query);
  if (normalized) {
    for (const [key, value] of Object.entries(normalized)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    token,
    query,
    cache = "no-store",
    next,
    idempotencyKey,
    timeoutMs,
    maxAttempts: maxAttemptsOverride,
  } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const url = buildUrl(path, query);
  const requestedAt = new Date().toISOString();

  let response!: Response;
  let responseText = "";
  const fetchTimeout = defaultFetchTimeoutMs(timeoutMs);
  const authMePath = path === "/auth/me" || path.endsWith("/auth/me");
  const maxAttempts =
    maxAttemptsOverride ??
    (method === "GET" ? 4 : authMePath ? 4 : 2);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : stringifyJson(body),
        cache,
        next,
        signal: AbortSignal.timeout(fetchTimeout),
      });
    } catch (cause) {
      const code = networkErrorCodeFromCause(cause);
      if (attempt < maxAttempts - 1 && isRetriableConnectFailure(code)) {
        await sleep(300 + attempt * 250);
        continue;
      }
      const message = networkErrorMessageFromCause(cause, code, BASE_URL);
      await logApiRequest({
        at: requestedAt,
        method,
        path,
        url,
        status: 503,
        ok: false,
        request: { query: query ?? null, body: body ?? null },
        response: null,
        errorCode: code,
        errorMessage: message,
      });
      throw new ApiError(503, code, message);
    }

    const retriableMethod = method === "GET" || (method === "POST" && authMePath);
    if (retriableMethod && attempt < maxAttempts - 1) {
      if (response.status === 429) {
        await sleep(retryAfterMs(response, 1200 + attempt * 800));
        continue;
      }
      if (response.status === 503 || response.status === 409) {
        responseText = await response.text();
        let payload: unknown = null;
        if (responseText) {
          try {
            payload = JSON.parse(responseText);
          } catch {
            payload = null;
          }
        }
        const failure = payload ? readApiFailure(payload) : null;
        const nestMessage = failure?.error.message ?? readPayloadMessage(payload);
        const code = normalizeRateLimitCode(
          response.status,
          failure?.error.code ?? "REQUEST_FAILED",
          nestMessage,
        );
        if (isSignInCheckConflictFromParts(response.status, code, nestMessage)) {
          await sleep(450 + attempt * 650);
          continue;
        }
      }
    }
    break;
  }

  const text = responseText || (await response.text());
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  let errorCode: string | undefined;
  let errorMessage: string | undefined;
  if (!response.ok) {
    const failure = readApiFailure(payload);
    if (failure) {
      errorCode = normalizeRateLimitCode(
        response.status,
        failure.error.code,
        failure.error.message,
      );
      errorMessage = failure.error.message;
    } else {
      errorMessage = readPayloadMessage(payload) || response.statusText;
    }
  }

  await logApiRequest({
    at: requestedAt,
    method,
    path,
    url,
    status: response.status,
    ok: response.ok,
    statusText: response.statusText,
    request: { query: query ?? null, body: body ?? null },
    response: payload ?? (text || null),
    errorCode,
    errorMessage,
  });

  if (!response.ok) {
    const failure = readApiFailure(payload);
    if (failure) {
      const code = normalizeRateLimitCode(
        response.status,
        failure.error.code,
        failure.error.message,
      );
      throw new ApiError(
        response.status,
        code,
        failure.error.message,
        failure.error.details,
        failure.error.traceId,
        failure.correlationId,
        failure.timestamp,
      );
    }
    const nestMessage = readPayloadMessage(payload);
    if (
      response.status === 404 &&
      (path.includes("/auth/me") || nestMessage.includes("/auth/me"))
    ) {
      throw new ApiError(
        404,
        "EGMS_ROUTES_MISSING",
        nestMessage || "EGMS auth routes are not available at this API base URL.",
      );
    }
    const fallbackCode = normalizeRateLimitCode(
      response.status,
      "REQUEST_FAILED",
      nestMessage,
    );
    throw new ApiError(
      response.status,
      fallbackCode,
      nestMessage || `Request failed with status ${response.status}`,
    );
  }

  const failure = readApiFailure(payload);
  if (failure) {
    const code = normalizeRateLimitCode(
      response.status,
      failure.error.code,
      failure.error.message,
    );
    throw new ApiError(
      response.status,
      code,
      failure.error.message,
      failure.error.details,
      failure.error.traceId,
      failure.correlationId,
      failure.timestamp,
    );
  }

  const envelope = payload as ApiEnvelope<T> | Record<string, unknown> | null;
  if (
    envelope &&
    typeof envelope === "object" &&
    "success" in envelope &&
    "data" in envelope
  ) {
    return (envelope as ApiEnvelope<T>).data;
  }
  return payload as T;
}

function hasExplicitPagination(query?: RequestOptions["query"]) {
  if (!query) return false;
  const page = query.page;
  return page !== undefined && page !== null && String(page) !== "";
}

export async function apiList<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T[]> {
  if (hasExplicitPagination(options.query)) {
    return (await apiPage<T>(path, options)).data;
  }
  return (await apiPage<T>(path, options)).data;
}

const DEFAULT_LIST_PAGE_SIZE = 20;
const MAX_LIST_PAGES = 500;

/**
 * Walk pages for `apiListAll`. Gateway lists (users, notifications, field-officers,
 * officer-devices, …) accept `page` + `limit` — Nest `forbidNonWhitelisted` rejects
 * unknown `pageSize` with 400. Older dual `pageSize`+`limit` injection caused a
 * failed request then a bare-GET fallback on every first page.
 */
async function loadListPage<T>(
  path: string,
  options: RequestOptions,
  page: number,
  pageSize: number,
): Promise<Paginated<T>> {
  try {
    return await apiPage<T>(path, {
      ...options,
      query: { ...options.query, page, limit: pageSize },
    });
  } catch (error) {
    if (page === 1 && error instanceof ApiError && error.status === 400) {
      return apiPage<T>(path, options);
    }
    throw error;
  }
}

export async function apiListAllOrEmpty<T>(
  path: string,
  options: RequestOptions = {},
  pagination: { pageSize?: number; maxPages?: number } = {},
): Promise<T[]> {
  try {
    return await apiListAll<T>(path, options, pagination);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
      return [];
    }
    throw error;
  }
}

export async function apiListAll<T>(
  path: string,
  options: RequestOptions = {},
  pagination: {
    pageSize?: number;
    maxPages?: number;
    /** Stop after this many rows (safety cap for mis-reported hasNextPage). */
    maxItems?: number;
  } = {},
): Promise<T[]> {
  const pageSize = pagination.pageSize ?? DEFAULT_LIST_PAGE_SIZE;
  const maxPages = pagination.maxPages ?? MAX_LIST_PAGES;
  const maxItems = pagination.maxItems;
  const rows: T[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await loadListPage<T>(path, options, page, pageSize);
    if (!result.data.length) break;

    rows.push(...result.data);

    const { pageInfo } = result;
    if (maxItems != null && rows.length >= maxItems) break;
    if (result.data.length < pageSize) break;
    if (page > 1 && pageInfo.currentPage < page) break;
    if (!pageInfo.hasNextPage) break;
    if (pageInfo.totalPages > 0 && page >= pageInfo.totalPages) break;
    if (pageInfo.totalPages > 0 && pageInfo.currentPage >= pageInfo.totalPages) break;
  }

  return rows;
}

export async function apiPage<T>(
  path: string,
  options: RequestOptions = {},
): Promise<Paginated<T>> {
  const result = await apiRequest<Paginated<T> | T[] | null>(path, options);
  if (Array.isArray(result)) {
    return {
      data: result,
      pageInfo: {
        currentPage: 1,
        pageSize: result.length,
        totalPages: 1,
        totalItems: result.length,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }
  if (result && Array.isArray(result.data)) return result;
  return {
    data: [],
    pageInfo: {
      currentPage: 1,
      pageSize: 0,
      totalPages: 0,
      totalItems: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export function asReasonBody(reason?: string | null) {
  const trimmed = reason?.trim();
  return trimmed ? { reason: trimmed } : undefined;
}

export async function apiStream(
  path: string,
  options: RequestOptions & { accept?: string } = {},
): Promise<Response> {
  const { token, query, timeoutMs, accept = "text/event-stream" } = options;
  const headers: Record<string, string> = { Accept: accept };
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = buildUrl(path, query);
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    cache: "no-store",
    signal:
      timeoutMs === 0
        ? undefined
        : AbortSignal.timeout(defaultFetchTimeoutMs(timeoutMs)),
  });
  if (!response.ok) {
    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    const failure = readApiFailure(payload);
    throw new ApiError(
      response.status,
      failure?.error.code ?? "REQUEST_FAILED",
      failure?.error.message || readPayloadMessage(payload) || response.statusText,
      failure?.error.details,
      failure?.error.traceId,
      failure?.correlationId,
      failure?.timestamp,
    );
  }
  return response;
}

export async function apiDownload(
  path: string,
  options: RequestOptions = {},
): Promise<{
  blob: Blob;
  contentType: string;
  filename: string;
}> {
  const { token, query, timeoutMs } = options;
  const headers: Record<string, string> = { Accept: "*/*" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = buildUrl(path, query);
  const response = await fetch(url, {
    method: "GET",
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(defaultFetchTimeoutMs(timeoutMs)),
  });
  if (!response.ok) {
    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    const failure = readApiFailure(payload);
    throw new ApiError(
      response.status,
      failure?.error.code ?? "REQUEST_FAILED",
      failure?.error.message || readPayloadMessage(payload) || response.statusText,
      failure?.error.details,
      failure?.error.traceId,
      failure?.correlationId,
      failure?.timestamp,
    );
  }
  const filename =
    response.headers.get("content-disposition")?.match(/filename="?([^";]+)"?/)?.[1] ??
    "download";
  return {
    blob: await response.blob(),
    contentType: response.headers.get("content-type") ?? "application/octet-stream",
    filename,
  };
}
