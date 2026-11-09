import "server-only";
import type { ApiEnvelope, Paginated } from "@/lib/api/types";
import { readApiFailure } from "@/lib/api/error-envelope";
import { stringifyJson, writeDebugPayload, writeDebugResponse } from "@/lib/api/debug";

import { getApiBaseUrl } from "@/lib/api/config";
import {
  isRateLimitResponse,
  normalizeRateLimitCode,
  retryAfterMs,
  sleep,
} from "@/lib/api/rate-limit";

const BASE_URL = getApiBaseUrl();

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
    return (
      this.status === 503 &&
      (      this.code === "ECONNREFUSED" ||
        this.code === "NETWORK_ERROR" ||
        this.code === "ETIMEDOUT" ||
        this.code === "UND_ERR_CONNECT_TIMEOUT" ||
        this.code === "ENOTFOUND")
    );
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

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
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
  } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const url = buildUrl(path, query);
  await writeDebugPayload({
    at: new Date().toISOString(),
    method,
    path,
    url,
    query: query ?? null,
    body: body ?? null,
    headers: {
      Accept: headers.Accept,
      ...(headers["Content-Type"]
        ? { "Content-Type": headers["Content-Type"] }
        : {}),
      ...(token ? { Authorization: "Bearer [redacted]" } : {}),
    },
  });

  let response!: Response;
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      response = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : stringifyJson(body),
        cache,
        next,
        signal:
          timeoutMs && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : undefined,
      });
      if (response.status === 429 && method === "GET" && attempt === 0) {
        await sleep(retryAfterMs(response));
        continue;
      }
      break;
    }
  } catch (cause) {
    const code =
      cause instanceof Error && cause.name === "TimeoutError"
        ? "ETIMEDOUT"
        : cause instanceof Error && "cause" in cause
          ? (cause.cause as { code?: string } | undefined)?.code
          : undefined;
    const detail =
      code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE"
        ? "The gateway certificate could not be verified by Node."
        : "Check your connection and try again.";
    await writeDebugResponse({
      at: new Date().toISOString(),
      ok: false,
      status: 503,
      code: code ?? "NETWORK_ERROR",
      message: `Unable to reach the EGMS gateway. ${detail}`,
    });
    throw new ApiError(
      503,
      code ?? "NETWORK_ERROR",
      `Unable to reach the EGMS gateway. ${detail}`,
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  await writeDebugResponse({
    at: new Date().toISOString(),
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    body: payload ?? (text || null),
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

async function loadListPage<T>(
  path: string,
  options: RequestOptions,
  page: number,
  pageSize: number,
): Promise<Paginated<T>> {
  try {
    return await apiPage<T>(path, {
      ...options,
      query: { ...options.query, page, pageSize },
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
  pagination: { pageSize?: number; maxPages?: number } = {},
): Promise<T[]> {
  const pageSize = pagination.pageSize ?? DEFAULT_LIST_PAGE_SIZE;
  const maxPages = pagination.maxPages ?? MAX_LIST_PAGES;
  const rows: T[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await loadListPage<T>(path, options, page, pageSize);
    if (!result.data.length) break;

    rows.push(...result.data);

    const { pageInfo } = result;
    if (!pageInfo.hasNextPage) break;
    if (pageInfo.totalPages > 0 && page >= pageInfo.totalPages) break;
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
