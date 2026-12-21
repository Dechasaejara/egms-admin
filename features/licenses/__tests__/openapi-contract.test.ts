import { describe, expect, it } from "vitest";
import {
  LICENSE_TYPE_CODES,
  attachLicenseApplicationDocumentsInputSchema,
  createLicenseApplicationInputSchema,
  licenseReasonInputSchema,
  licenseTypeCodeSchema,
} from "@/features/licenses/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("licenses vs OpenAPI", () => {
  it("locks CreateLicenseApplicationDto.licenseType", () => {
    const expected = OPENAPI_ENUMS["CreateLicenseApplicationDto.licenseType"];
    expect(expected).toEqual([
      "MANUFACTURING",
      "IMPORT",
      "EXPORT",
      "DISTRIBUTION",
      "WHOLESALE",
      "RETAIL",
      "WAREHOUSE",
      "SPECIAL",
      "OTHER",
    ]);
    expect([...LICENSE_TYPE_CODES]).toEqual(expected);
    expect(licenseTypeCodeSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateLicenseApplicationDto", createLicenseApplicationInputSchema],
    ["AttachLicenseDocumentsDto", attachLicenseApplicationDocumentsInputSchema],
    ["ReviewLicenseDto", licenseReasonInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it("requires objectId and documentType on each attached document", () => {
    const [objectId, documentType] = OPENAPI_DTOS.LicenseDocumentAttachmentDto.required;
    expect([objectId, documentType]).toEqual(["objectId", "documentType"]);
    expect(
      attachLicenseApplicationDocumentsInputSchema.safeParse({
        documents: [{ objectId: "obj_1", documentType: "TRADE_LICENSE" }],
      }).success,
    ).toBe(true);
    expect(
      attachLicenseApplicationDocumentsInputSchema.safeParse({
        documents: [{ documentType: "TRADE_LICENSE" }],
      }).success,
    ).toBe(false);
  });

  it.each(["IMPORTER", "MANUFACTURER", "TRANSPORT", "PRODUCTION"])(
    "rejects undocumented license type %s",
    (type) => {
      expect(licenseTypeCodeSchema.safeParse(type).success).toBe(false);
    },
  );
});
