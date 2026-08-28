import "server-only";
import type { ApiEnvelope, Paginated } from "@/lib/api/types";
import { writeDebugPayload, writeDebugResponse } from "@/lib/api/debug";

const BASE_URL =
  process.env.EGMS_API_BASE_URL ?? "https://egms1.onrender.com/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  query?: Record<string, string | number | undefined | null>;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
};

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
  const { method = "GET", body, token, query, cache = "no-store", next } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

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

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache,
      next,
    });
  } catch (cause) {
    const code =
      cause instanceof Error && "cause" in cause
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
    const envelope = payload as
      | { error?: { code?: string; message?: string; details?: unknown } }
      | null;
    throw new ApiError(
      response.status,
      envelope?.error?.code ?? "REQUEST_FAILED",
      envelope?.error?.message ?? `Request failed with status ${response.status}`,
      envelope?.error?.details,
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

export async function apiList<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T[]> {
  const result = await apiPage<T>(path, options);
  return result.data;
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
