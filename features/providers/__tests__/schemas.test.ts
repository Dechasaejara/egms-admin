import { describe, expect, it } from "vitest";
import { EXTERNAL_SYSTEM_TYPES } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";
import { parseProvidersListUrlQuery } from "@/features/providers/schemas";
import {
  PROVIDER_PERMISSION,
  listProvidersQuerySchema,
  parseListProvidersQuery,
  providerSchema,
  providerTypeSchema,
  safeParseListProvidersQuery,
  safeParseProvider,
  safeParseUpsertProviderCredentialInput,
  safeParseUpsertProviderInput,
  upsertProviderCredentialInputSchema,
  upsertProviderInputSchema,
} from "@/features/providers/schemas";

const CONTRACT_PROVIDER_TYPES = [
  "FAYDA",
  "TIN_REGISTRY",
  "TELEBIRR",
  "CBE_BIRR",
  "ETHSWITCH",
  "CUSTOMS",
  "SMS_PROVIDER",
  "EMAIL_PROVIDER",
  "PUSH_PROVIDER",
  "OTHER",
] as const;

const UNDOCUMENTED_PROVIDER_TYPES = [
  "ERP",
  "SIGTAS",
  "STRIPE",
  "WEBHOOK",
] as const;

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "ACTIVE" },
  { type: "FAYDA" },
  { enabled: true },
  { q: "fayda" },
] as const;

const documentedProvider = {
  id: "sys_1",
  code: "FAYDA",
  name: "Fayda",
  type: "FAYDA",
  baseUrl: "https://fayda.example",
  enabled: true,
};

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("provider type schema", () => {
  it("locks GET /admin/external-systems type values", () => { // pragma: allowlist secret
    expect([...EXTERNAL_SYSTEM_TYPES]).toEqual([...CONTRACT_PROVIDER_TYPES]);
    expect(providerTypeSchema.options).toEqual([...CONTRACT_PROVIDER_TYPES]);
  });

  it.each(CONTRACT_PROVIDER_TYPES)("accepts documented type %s", (type) => {
    expect(providerTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_PROVIDER_TYPES)(
    "rejects undocumented type %s",
    (type) => {
      expect(providerTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("providerSchema", () => {
  it("parses a documented GET /admin/external-systems row", () => { // pragma: allowlist secret
    expect(providerSchema.parse(documentedProvider)).toMatchObject(
      documentedProvider,
    );
  });

  it("rejects a payload missing id, code, or name", () => {
    expect(safeParseProvider({ code: "FAYDA", name: "Fayda", type: "FAYDA" }).success).toBe(
      false,
    );
    expect(
      safeParseProvider({ id: "sys_1", name: "Fayda", type: "FAYDA" }).success,
    ).toBe(false);
  });
});

describe("upsertProviderInputSchema", () => {
  it("accepts documented PUT /admin/external-systems fields", () => { // pragma: allowlist secret
    expect(
      upsertProviderInputSchema.parse({
        code: "FAYDA",
        name: "Fayda",
        type: "FAYDA",
        enabled: true,
      }),
    ).toMatchObject({ code: "FAYDA", type: "FAYDA" });
  });

  it("rejects undocumented provider type on upsert", () => {
    expect(
      safeParseUpsertProviderInput({
        code: "ERP",
        name: "ERP",
        type: "ERP",
      }).success,
    ).toBe(false);
  });
});

describe("upsertProviderCredentialInputSchema", () => {
  it("accepts documented credential fields", () => {
    expect(
      upsertProviderCredentialInputSchema.parse({
        credentialType: "api_key",
        secretRef: "vault/fayda",
        active: true,
      }),
    ).toMatchObject({ credentialType: "api_key", secretRef: "vault/fayda" });
  });

  it("rejects credential input missing secretRef", () => {
    expect(
      safeParseUpsertProviderCredentialInput({ credentialType: "api_key" })
        .success,
    ).toBe(false);
  });
});

describe("listProvidersQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListProvidersQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(listProvidersQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented provider list filter %j",
    (filter) => {
      expect(safeParseListProvidersQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListProvidersQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListProvidersQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("providers list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseProvidersListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
      limit: 20,
    });
  });
});

describe("provider permission gate", () => {
  it("locks admin:system for /providers", () => { // pragma: allowlist secret
    expect(PROVIDER_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["admin:system"]))).toBe(true); // pragma: allowlist secret
    expect(hasAdminSystem(actor(["report:read"]))).toBe(false); // pragma: allowlist secret
  });
});
