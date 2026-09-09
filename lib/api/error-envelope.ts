export type ApiErrorBody = {
  code: string;
  message: string;
  details?: unknown;
  traceId?: string;
};

export type ApiFailureEnvelope = {
  success: false;
  error: ApiErrorBody;
  correlationId?: string;
  timestamp?: string;
};

const INTERNAL_MESSAGE_PATTERNS = [
  /\bprisma\b/i,
  /\bP20\d{2}\b/,
  /\bunique constraint\b/i,
  /\bforeign key constraint\b/i,
  /\binvocation in\b/i,
  /\bnode_modules\b/i,
  /^\s*at\s+\S+\s+\(/m,
  /\bstack trace\b/i,
  /\bECONNREFUSED\b/,
  /\bSQLITE_/i,
  /\bQueryFailedError\b/i,
  /\bDriverAdapterError\b/i,
  /\bBad Request Exception\b/i,
];

export function isInternalErrorMessage(message?: string | null): boolean {
  if (!message?.trim()) return false;
  return INTERNAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(message));
}

export function sanitizeApiMessage(message?: string | null): string | undefined {
  const trimmed = message?.trim();
  if (!trimmed || isInternalErrorMessage(trimmed)) return undefined;
  return trimmed;
}

export function readApiFailure(payload: unknown): ApiFailureEnvelope | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  if (record.success !== false) return null;

  const error = record.error;
  if (!error || typeof error !== "object") {
    return {
      success: false,
      error: {
        code: "REQUEST_FAILED",
        message: "",
      },
      correlationId:
        typeof record.correlationId === "string" ? record.correlationId : undefined,
      timestamp: typeof record.timestamp === "string" ? record.timestamp : undefined,
    };
  }

  const err = error as Record<string, unknown>;
  return {
    success: false,
    error: {
      code: typeof err.code === "string" ? err.code : "REQUEST_FAILED",
      message: typeof err.message === "string" ? err.message : "",
      details: err.details,
      traceId: typeof err.traceId === "string" ? err.traceId : undefined,
    },
    correlationId:
      typeof record.correlationId === "string" ? record.correlationId : undefined,
    timestamp: typeof record.timestamp === "string" ? record.timestamp : undefined,
  };
}
