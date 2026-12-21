import {
  DISTRIBUTION_LIST_LIMIT_DEFAULT,
  DISTRIBUTION_PARTNER_STATUSES,
  type DistributionPartnerStatusValue,
} from "@/features/distribution/schemas";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type DistributionListUrlQuery = {
  organizationId?: string;
  status?: DistributionPartnerStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(DISTRIBUTION_PARTNER_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseDistributionPartnerListStatus(
  value?: string | null,
): DistributionPartnerStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status)
    ? (status as DistributionPartnerStatusValue)
    : undefined;
}

export function parseDistributionListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): DistributionListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parseDistributionPartnerListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize:
      pagination.pageSize ||
      DEFAULT_PAGE_SIZE ||
      DISTRIBUTION_LIST_LIMIT_DEFAULT,
  };
}
