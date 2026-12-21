import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import {
  parseEdgeListTab,
  type EdgeListTabValue,
} from "@/features/edge/schemas";

export type EdgeListUrlQuery = {
  organizationId?: string;
  tab: EdgeListTabValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseEdgeListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): EdgeListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    tab: parseEdgeListTab(one(searchParams.tab)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function edgeListHref(query: {
  organizationId?: string;
  tab?: EdgeListTabValue;
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams();
  if (query.organizationId) params.set("organizationId", query.organizationId);
  if (query.tab && query.tab !== "gateways") params.set("tab", query.tab);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.pageSize && query.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(query.pageSize));
  }
  const search = params.toString();
  return search ? `/edge?${search}` : "/edge";
}

export function edgeGatewayHref(id: string, organizationId?: string) {
  return organizationId
    ? `/edge/gateways/${id}?organizationId=${encodeURIComponent(organizationId)}`
    : `/edge/gateways/${id}`;
}

export function edgeDeviceHref(id: string, organizationId?: string) {
  return organizationId
    ? `/edge/devices/${id}?organizationId=${encodeURIComponent(organizationId)}`
    : `/edge/devices/${id}`;
}
