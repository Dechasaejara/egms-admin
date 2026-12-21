import { describe, expect, it } from "vitest";
import {
  USER_TYPES,
  assignUserRolesInputSchema,
  createUserInputSchema,
  updateUserInputSchema,
  userTypeSchema,
} from "@/features/users/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("users vs OpenAPI", () => {
  it("locks CreateUserDto.userType and UpdateUserDto.userType", () => {
    const expected = [
      "PLATFORM_ADMIN",  // pragma: allowlist secret
      "TAX_AUTHORITY",
      "FIELD_OFFICER",
      "ORGANIZATION_USER",
      "CITIZEN",
    ];
    expect(OPENAPI_ENUMS["CreateUserDto.userType"]).toEqual(expected);
    expect(OPENAPI_ENUMS["UpdateUserDto.userType"]).toEqual(expected);
    expect([...USER_TYPES]).toEqual(expected);
    expect(userTypeSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateUserDto", createUserInputSchema],
    ["UpdateUserDto", updateUserInputSchema],
    ["AssignRolesDto", assignUserRolesInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it.each(["ADMIN", "ORGANIZATION_ADMIN", "OFFICER", "PUBLIC"])(  // pragma: allowlist secret
    "rejects undocumented user type %s",
    (type) => {
      expect(userTypeSchema.safeParse(type).success).toBe(false);
      expect(updateUserInputSchema.safeParse({ userType: type }).success).toBe(
        false,
      );
    },
  );

  it("requires at least one role id when assigning roles", () => {
    expect(assignUserRolesInputSchema.safeParse({ roleIds: [] }).success).toBe(
      false,
    );
    expect(
      assignUserRolesInputSchema.safeParse({ roleIds: ["r1"], organizationId: "o" })
        .success,
    ).toBe(true);
  });
});
