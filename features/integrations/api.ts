import "server-only";

import {
  listIntegrationRequests,
  listIntegrationRequestsPage,
} from "@/lib/api/edge";
import type { IntegrationRequest, Paginated } from "@/lib/api/types";
import {
  integrationRequestSchema,
  listIntegrationRequestsQuerySchema,
  type ListIntegrationRequestsQuery,
} from "@/features/integrations/schemas";

function logIntegrationParseFailure(scope: string, error: unknown) {
  console.error(`Integration ${scope} failed schema parse`, error);
}

function keepRequest(
  scope: string,
  request: IntegrationRequest,
): IntegrationRequest {
  const parsed = integrationRequestSchema.safeParse(request);
  if (!parsed.success) {
    logIntegrationParseFailure(scope, parsed.error.flatten());
  }
  return request;
}

export async function listIntegrationRequestsForFeature(
  token: string,
  filters: ListIntegrationRequestsQuery | Record<string, unknown> = {},
): Promise<Paginated<IntegrationRequest>> {
  const query = listIntegrationRequestsQuerySchema.parse(filters);
  const page = await listIntegrationRequestsPage(token, {
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepRequest("request list row", row)),
  };
}

export async function listIntegrationRequestsLookupForFeature(
  token: string,
): Promise<IntegrationRequest[]> {
  const rows = await listIntegrationRequests(token);
  return rows.map((row) => keepRequest("request lookup row", row));
}

export {
  listIntegrationRequests,
  listIntegrationRequestsPage,
} from "@/lib/api/edge";
