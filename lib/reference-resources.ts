import type { AdminReferenceResource } from "@/lib/api/types";

export const REFERENCE_SLUGS = [
  "languages",
  "regions",
  "zones",
  "woredas",
  "kebeles",
  "categories",
  "marking-types",
  "units",
  "ports",
] as const;

export type ReferenceSlug = (typeof REFERENCE_SLUGS)[number];

export type ReferenceResourceConfig = {
  slug: ReferenceSlug;
  apiResource: AdminReferenceResource;
  labelKey:
    | "reference.languages"
    | "reference.regions"
    | "reference.zones"
    | "reference.woredas"
    | "reference.kebeles"
    | "reference.categories"
    | "reference.markingTypes"
    | "reference.units"
    | "reference.ports";
  adminOnly: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  parentApiResource?: AdminReferenceResource;
  parentIdField?: "regionId" | "zoneId" | "woredaId";
  parentSlug?: ReferenceSlug;
  childSlug?: ReferenceSlug;
  childParentField?: "regionId" | "zoneId" | "woredaId";
};

export const REFERENCE_RESOURCE_CONFIG: Record<ReferenceSlug, ReferenceResourceConfig> = {
  languages: {
    slug: "languages",
    apiResource: "languages",
    labelKey: "reference.languages",
    adminOnly: false,
    canCreate: true,
    canUpdate: true,
  },
  regions: {
    slug: "regions",
    apiResource: "regions",
    labelKey: "reference.regions",
    adminOnly: false,
    canCreate: true,
    canUpdate: true,
    childSlug: "zones",
    childParentField: "regionId",
  },
  zones: {
    slug: "zones",
    apiResource: "zones",
    labelKey: "reference.zones",
    adminOnly: true,
    canCreate: true,
    canUpdate: true,
    parentApiResource: "regions",
    parentIdField: "regionId",
    parentSlug: "regions",
    childSlug: "woredas",
    childParentField: "zoneId",
  },
  woredas: {
    slug: "woredas",
    apiResource: "woredas",
    labelKey: "reference.woredas",
    adminOnly: true,
    canCreate: true,
    canUpdate: true,
    parentApiResource: "zones",
    parentIdField: "zoneId",
    parentSlug: "zones",
    childSlug: "kebeles",
    childParentField: "woredaId",
  },
  kebeles: {
    slug: "kebeles",
    apiResource: "kebeles",
    labelKey: "reference.kebeles",
    adminOnly: true,
    canCreate: true,
    canUpdate: true,
    parentApiResource: "woredas",
    parentIdField: "woredaId",
    parentSlug: "woredas",
  },
  categories: {
    slug: "categories",
    apiResource: "goods-categories",
    labelKey: "reference.categories",
    adminOnly: true,
    canCreate: true,
    canUpdate: true,
  },
  "marking-types": {
    slug: "marking-types",
    apiResource: "marking-types",
    labelKey: "reference.markingTypes",
    adminOnly: false,
    canCreate: false,
    canUpdate: true,
  },
  units: {
    slug: "units",
    apiResource: "units-of-measure",
    labelKey: "reference.units",
    adminOnly: false,
    canCreate: true,
    canUpdate: true,
  },
  ports: {
    slug: "ports",
    apiResource: "ports",
    labelKey: "reference.ports",
    adminOnly: true,
    canCreate: true,
    canUpdate: true,
  },
};

export function isReferenceSlug(value: string): value is ReferenceSlug {
  return REFERENCE_SLUGS.includes(value as ReferenceSlug);
}

export function referenceListPath(slug: ReferenceSlug) {
  return `/reference/${slug}`;
}

export function referenceDetailPath(slug: ReferenceSlug, id: string) {
  return `/reference/${slug}/${id}`;
}

export function referenceRevalidatePaths(slug: ReferenceSlug, id?: string) {
  const paths = [referenceListPath(slug), "/reference"];
  if (id) paths.push(referenceDetailPath(slug, id));
  return paths;
}

export function apiResourceToSlug(
  resource: AdminReferenceResource,
): ReferenceSlug | null {
  if (resource === "goods-categories") return "categories";
  if (resource === "units-of-measure") return "units";
  if (resource === "ports") return "ports";
  if (resource === "marking-types") return "marking-types";
  return resource as ReferenceSlug;
}

export function referenceConfigForSlug(slug: ReferenceSlug) {
  return REFERENCE_RESOURCE_CONFIG[slug];
}
