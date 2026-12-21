import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable in this environment. `/designer` URL
 * params follow the live studio (`organizationId`, `productId`,
 * `productVariantId`, `stampId`) and `lib/actions/designer.ts`.
 */
export const designerUrlQuerySchema = z.object({
  organizationId: z.string().min(1).optional(),
  productId: z.string().min(1).optional(),
  productVariantId: z.string().min(1).optional(),
  stampId: z.string().min(1).optional(),
});

export type DesignerUrlQuery = z.infer<typeof designerUrlQuerySchema>;

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseDesignerUrlQuery(
  params: Record<string, string | string[] | undefined> = {},
): DesignerUrlQuery {
  const parsed = designerUrlQuerySchema.safeParse({
    organizationId: one(params.organizationId)?.trim() || undefined,
    productId: one(params.productId)?.trim() || undefined,
    productVariantId: one(params.productVariantId)?.trim() || undefined,
    stampId: one(params.stampId)?.trim() || undefined,
  });
  return parsed.success ? parsed.data : {};
}

export function safeParseDesignerUrlQuery(input: unknown) {
  return designerUrlQuerySchema.safeParse(input);
}
