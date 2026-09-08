import type { UidComponent } from "@/lib/api/types";

const CODE_TYPES = new Set([
  "ORGANIZATION_CODE",
  "PRODUCT_CODE",
  "MARKING_TYPE_CODE",
  "FACILITY_CODE",
]);

function trimOptional(value: unknown): string | undefined {
  if (value == null) return undefined;
  const text = String(value).trim();
  return text || undefined;
}

function numberOptional(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function sanitizeUidComponentForCreate(
  raw: Partial<UidComponent> & Record<string, unknown>,
  position: number,
): UidComponent {
  const type = String(raw.type ?? "ORGANIZATION_CODE");
  const component: UidComponent = { position, type };

  if (type === "FIXED_TEXT") {
    const literalValue = trimOptional(raw.literalValue);
    if (literalValue) component.literalValue = literalValue;
    return component;
  }

  if (type === "SEQUENCE") {
    component.sequenceKey = trimOptional(raw.sequenceKey) ?? "default";
    component.width = numberOptional(raw.width) ?? 8;
    component.paddingCharacter = trimOptional(raw.paddingCharacter) ?? "0";
    return component;
  }

  if (type === "DATE") {
    component.dateFormat = trimOptional(raw.dateFormat) ?? "YYMMDD";
    return component;
  }

  if (type === "CHECK_DIGIT") {
    component.checksumAlgorithm = trimOptional(raw.checksumAlgorithm) ?? "MOD10";
    return component;
  }

  if (CODE_TYPES.has(type)) {
    return component;
  }

  return component;
}

export function sanitizeUidComponentsForCreate(
  components: unknown,
): UidComponent[] {
  if (!Array.isArray(components)) return [];
  return components.map((item, index) =>
    sanitizeUidComponentForCreate(
      (item ?? {}) as Partial<UidComponent> & Record<string, unknown>,
      index,
    ),
  );
}

export function uidComponentDefaults(type: string, position: number): UidComponent {
  return sanitizeUidComponentForCreate({ type }, position);
}
