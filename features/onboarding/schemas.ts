import { z } from "zod";
import {
  createOrganizationInputSchema,
  organizationTypeSchema,
  ORGANIZATION_TYPES,
} from "@/features/organizations/schemas";

/**
 * Sibling `egms-docs` was unavailable. `/onboarding` creates an organization
 * with the same fields as `features/organizations/schemas.ts` and
 * `lib/actions/organizations.ts`.
 */
export { ORGANIZATION_TYPES, createOrganizationInputSchema, organizationTypeSchema };

export const ONBOARDING_PERMISSIONS = {
  create: "organization:create",
} as const;

export const onboardOrganizationInputSchema = createOrganizationInputSchema;

export type OnboardOrganizationInputValue = z.infer<
  typeof onboardOrganizationInputSchema
>;

export function parseOnboardOrganizationInput(input: unknown) {
  return onboardOrganizationInputSchema.parse(input);
}

export function safeParseOnboardOrganizationInput(input: unknown) {
  return onboardOrganizationInputSchema.safeParse(input);
}
