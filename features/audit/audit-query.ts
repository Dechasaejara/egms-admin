export const AUDIT_MAX_RANGE_DAYS = 92;
export const AUDIT_MAX_ROW_OFFSET = 2000;
export const AUDIT_EXPORT_MAX_ROWS = 5000;
export const AUDIT_DEFAULT_WINDOW_DAYS = 31;

export type AuditDateRange = {
  from: string;
  to: string;
};

export type AuditQueryWindow = {
  from: string;
  to: string;
};

function toDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function defaultAuditDateRange(now = new Date()): AuditDateRange {
  const to = toDateOnly(now);
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - (AUDIT_DEFAULT_WINDOW_DAYS - 1));
  return { from: toDateOnly(start), to };
}

export function parseAuditDateRange(params: {
  from?: string;
  to?: string;
}): AuditDateRange {
  const defaults = defaultAuditDateRange();
  const from = params.from?.trim() || defaults.from;
  const to = params.to?.trim() || defaults.to;
  return { from, to };
}

export function auditRangeInclusiveDays(from: string, to: string) {
  const start = Date.parse(`${from}T00:00:00.000Z`);
  const end = Date.parse(`${to}T00:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return Number.NaN;
  const span = Math.floor((end - start) / 86_400_000) + 1;
  return span;
}

export function isAuditDateRangeValid(from: string, to: string) {
  const days = auditRangeInclusiveDays(from, to);
  return Number.isFinite(days) && days >= 1 && days <= AUDIT_MAX_RANGE_DAYS;
}

export function isAuditListOffsetAllowed(page: number, pageSize: number) {
  if (page < 1 || pageSize < 1) return false;
  return (page - 1) * pageSize <= AUDIT_MAX_ROW_OFFSET;
}