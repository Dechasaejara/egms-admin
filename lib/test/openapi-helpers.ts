import { expect } from "vitest";
import type { z } from "zod";
import type { OpenApiDto } from "@/lib/test/openapi-contract";

type ObjectSchema = z.ZodObject<z.ZodRawShape>;

export function schemaKeys(schema: ObjectSchema) {
  return Object.keys(schema.shape).sort();
}

export function schemaRequiredKeys(schema: ObjectSchema) {
  return Object.entries(schema.shape)
    .filter(([, field]) => !field.isOptional())
    .map(([key]) => key)
    .sort();
}

export function expectSchemaMatchesDto(schema: ObjectSchema, dto: OpenApiDto) {
  expect(schemaKeys(schema)).toEqual([...dto.properties].sort());
  expect(schemaRequiredKeys(schema)).toEqual([...dto.required].sort());
}

export function expectPayloadWithinDto(payload: unknown, dto: OpenApiDto) {
  expect(payload).toBeTypeOf("object");
  const defined = Object.entries(payload as Record<string, unknown>)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key);
  const unknown = defined.filter((key) => !dto.properties.includes(key));
  expect(unknown, `keys not in OpenAPI DTO: ${unknown.join(", ")}`).toEqual([]);
  const missing = dto.required.filter((key) => !defined.includes(key));
  expect(missing, `required OpenAPI keys missing: ${missing.join(", ")}`).toEqual(
    [],
  );
}

export function formDataOf(values: Record<string, string | string[]>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      formData.append(key, item);
    }
  }
  return formData;
}
