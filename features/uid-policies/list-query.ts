import {
  UID_POLICY_LIST_LIMIT_DEFAULT,
  UID_POLICY_STATUSES,
  type UidPolicyStatusValue,
} from "@/features/uid-policies/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

export type UidPoliciesListUrlQuery = {
  organizationId?: string;
  status?: UidPolicyStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(UID_POLICY_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseUidPolicyListStatus(
  value?: string | null,
): UidPolicyStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status) ? (status as UidPolicyStatusValue) : undefined;
}

export function uidPolicyStatusFacetOptions(locale: Locale) {
  return UID_POLICY_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseUidPoliciesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): UidPoliciesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;
  return {
    organizationId,
    status: parseUidPolicyListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || UID_POLICY_LIST_LIMIT_DEFAULT,
  };
}
