import "server-only";

import {
  createFieldOfficer,
  getFieldOfficer,
  listFieldOfficersPage,
  patchFieldOfficerStatus,
  type FieldOfficerCreateInput,
  type FieldOfficerStatusInput,
} from "@/lib/api/field-officers";
import type { AuthUser, Paginated } from "@/lib/api/types";
import {
  createFieldOfficerInputSchema,
  fieldOfficerSchema,
  listFieldOfficersQuerySchema,
  patchFieldOfficerStatusInputSchema,
  type ListFieldOfficersQuery,
} from "@/features/field-officers/schemas";

function logFieldOfficerParseFailure(scope: string, error: unknown) {
  console.error(`Field officer ${scope} failed schema parse`, error);
}

function keepFieldOfficer(scope: string, officer: AuthUser): AuthUser {
  const parsed = fieldOfficerSchema.safeParse(officer);
  if (!parsed.success) {
    logFieldOfficerParseFailure(scope, parsed.error.flatten());
  }
  return officer;
}

export async function listFieldOfficersForFeature(
  token: string,
  filters: ListFieldOfficersQuery | Record<string, unknown> = {},
): Promise<Paginated<AuthUser>> {
  const query = listFieldOfficersQuerySchema.parse(filters);
  const page = await listFieldOfficersPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((officer) => keepFieldOfficer("list row", officer)),
  };
}

export async function getFieldOfficerForFeature(
  token: string,
  id: string,
): Promise<AuthUser> {
  const officer = await getFieldOfficer(token, id);
  return keepFieldOfficer("detail", officer);
}

export function createFieldOfficerForFeature(
  token: string,
  input: FieldOfficerCreateInput,
) {
  return createFieldOfficer(token, createFieldOfficerInputSchema.parse(input));
}

export function patchFieldOfficerStatusForFeature(
  token: string,
  id: string,
  input: FieldOfficerStatusInput,
) {
  const parsed = patchFieldOfficerStatusInputSchema.parse({
    status:
      typeof input.status === "string"
        ? input.status.trim().toUpperCase()
        : input.status,
    reason: input.reason,
  });
  return patchFieldOfficerStatus(token, id, parsed);
}

export {
  createFieldOfficer,
  getFieldOfficer,
  listAllFieldOfficers,
  listFieldOfficersPage,
  patchFieldOfficerStatus,
} from "@/lib/api/field-officers";
