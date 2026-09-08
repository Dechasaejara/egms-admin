import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { flattenApiErrorDetails } from "@/lib/validation/api-errors";
import { withAccessToken } from "@/lib/dal";

export type QueryFailure = {
  message: string;
  code: string;
  status: number;
  details?: string[];
};

export type QueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: QueryFailure };

export function isNextControlFlow(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const digest = Reflect.get(error, "digest");
  if (typeof digest !== "string") return false;
  return (
    digest.startsWith("NEXT_REDIRECT") ||
    digest.startsWith("NEXT_NOT_FOUND") ||
    digest.startsWith("NEXT_HTTP_ERROR_FALLBACK")
  );
}

export function rethrowIfNext(error: unknown): void {
  if (isNextControlFlow(error)) throw error;
}

export function toQueryFailure(error: unknown): QueryFailure {
  if (error instanceof ApiError) {
    const details = flattenApiErrorDetails(error.details);
    return {
      message: error.message,
      code: error.code,
      status: error.status,
      details: details.length ? details : undefined,
    };
  }
  return {
    message: error instanceof Error ? error.message : "Request failed.",
    code: "UNKNOWN",
    status: 500,
  };
}

export async function query<T>(
  fn: (token: string) => Promise<T>,
): Promise<QueryResult<T>> {
  try {
    return { ok: true, data: await withAccessToken(fn) };
  } catch (error) {
    rethrowIfNext(error);
    return { ok: false, error: toQueryFailure(error) };
  }
}

export async function queryPublic<T>(
  fn: () => Promise<T>,
): Promise<QueryResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    rethrowIfNext(error);
    return { ok: false, error: toQueryFailure(error) };
  }
}

export async function queryRecord<T>(
  fn: (token: string) => Promise<T | null | undefined>,
): Promise<QueryResult<T>> {
  const result = await query(fn);
  if (result.ok) {
    if (result.data == null) notFound();
    return { ok: true, data: result.data };
  }
  if (result.error.status === 404) notFound();
  return result;
}
