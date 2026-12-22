import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  inviteOrganizationMember: vi.fn(),
  updateOrganization: vi.fn(),
  createStampReturn: vi.fn(),
  rejectStampReturn: vi.fn(),
  createInspectionTemplate: vi.fn(),
  updateInspectionTemplate: vi.fn(),
  patchFieldOfficerStatus: vi.fn(),
}));

vi.mock("@/lib/actions/state", () => ({
  runMutation: async (_path: unknown, fn: (token: string) => Promise<unknown>) => {
    await fn("token");
    return { ok: true };
  },
  runRedirect: vi.fn(),
  denyUnauthorizedMutation: vi.fn(),
  mutationError: vi.fn(),
}));
vi.mock("@/lib/actions/action-auth", () => ({
  resolveActionUser: async () => ({ id: "u" }),
  isActionState: () => false,
  assertFieldOfficerManage: () => null,
  assertFieldOfficerCreate: () => null,
}));
vi.mock("@/lib/session", () => ({
  ALL_ORGS_VALUE: "all",
  setSelectedOrganizationId: vi.fn(),
}));
vi.mock("@/lib/dal", () => ({ withAccessToken: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/api/organizations", () => ({
  inviteOrganizationMember: mocks.inviteOrganizationMember,
  updateOrganization: mocks.updateOrganization,
}));
vi.mock("@/lib/api/stamps", () => ({
  createStampReturn: mocks.createStampReturn,
  rejectStampReturn: mocks.rejectStampReturn,
}));
vi.mock("@/features/inspection-templates/api", () => ({
  createInspectionTemplate: mocks.createInspectionTemplate,
  updateInspectionTemplate: mocks.updateInspectionTemplate,
  deleteInspectionTemplate: vi.fn(),
}));
vi.mock("@/features/field-officers/api", () => ({
  patchFieldOfficerStatus: mocks.patchFieldOfficerStatus,
  createFieldOfficer: vi.fn(),
}));

import {
  inviteMemberAction,
  updateOrganizationAction,
} from "@/features/organizations/actions";
import {
  createStampReturnAction,
  rejectStampReturnAction,
} from "@/lib/actions/stamps";
import {
  createInspectionTemplateAction,
  updateInspectionTemplateAction,
} from "@/features/inspection-templates/actions";
import { patchFieldOfficerStatusAction } from "@/features/field-officers/actions";
import { OPENAPI_DTOS } from "@/lib/test/openapi-contract";
import { expectPayloadWithinDto, formDataOf } from "@/lib/test/openapi-helpers";

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
});

describe("server actions send OpenAPI DTO keys only", () => {
  it("updateOrganizationAction drops fields UpdateOrganizationDto does not define", async () => {
    await updateOrganizationAction(
      "org1",
      {},
      formDataOf({
        organizationType: "MANUFACTURER",
        tin: "123",
        registrationNumber: "R1",
        regionId: "r",
        zoneId: "z",
        woredaId: "w",
        kebeleId: "k",
        legalNameEn: "Acme",
        legalNameAm: "አክሜ",
        tradeNameEn: "A",
        tradeNameAm: "አ",
        website: "https://a.example",
        contactEmail: "a@a.example",
        contactPhone: "+251",
      }),
    );
    const payload = mocks.updateOrganization.mock.calls[0][2];
    expectPayloadWithinDto(payload, OPENAPI_DTOS.UpdateOrganizationDto);
  });

  it("inviteMemberAction sends CreateOrganizationMemberDto, not userId", async () => {
    await inviteMemberAction(
      "org1",
      {},
      formDataOf({
        username: "abebe",
        firstName: "Abebe",
        lastName: "Kebede",
        roleCode: "ORG_ADMIN",  // pragma: allowlist secret
        email: "abebe@example.com",
      }),
    );
    const payload = mocks.inviteOrganizationMember.mock.calls[0][2];
    expectPayloadWithinDto(payload, OPENAPI_DTOS.CreateOrganizationMemberDto);
    expect(payload).not.toHaveProperty("userId");
  });

  it("inviteMemberAction rejects the legacy userId-only form", async () => {
    const result = await inviteMemberAction(
      "org1",
      {},
      formDataOf({ userId: "u1", roleCode: "ORG_ADMIN" }),  // pragma: allowlist secret
    );
    expect(result.errorKey).toBeDefined();
    expect(mocks.inviteOrganizationMember).not.toHaveBeenCalled();
  });

  it("createStampReturnAction requires a documented reasonCode", async () => {
    const base = {
      stampId: ["s1"],
      organizationId: "o1",
      reason: "surplus",
    };
    const missing = await createStampReturnAction({}, formDataOf(base));
    expect(missing.errorKey).toBeDefined();
    const invalid = await createStampReturnAction(
      {},
      formDataOf({ ...base, reasonCode: "OTHER" }),
    );
    expect(invalid.errorKey).toBeDefined();
    expect(mocks.createStampReturn).not.toHaveBeenCalled();

    await createStampReturnAction(
      {},
      formDataOf({ ...base, reasonCode: "UNUSED_SURPLUS" }),
    );
    expectPayloadWithinDto(
      mocks.createStampReturn.mock.calls[0][1],
      OPENAPI_DTOS.CreateStampReturnDto,
    );
  });

  it("rejectStampReturnAction requires reason per RejectStampReturnDto", async () => {
    const result = await rejectStampReturnAction("r1", {}, formDataOf({}));
    expect(result.errorKey).toBeDefined();
    expect(mocks.rejectStampReturn).not.toHaveBeenCalled();
    await rejectStampReturnAction("r1", {}, formDataOf({ reason: "damaged" }));
    expect(mocks.rejectStampReturn).toHaveBeenCalledWith(
      "token",
      "r1",
      "damaged",
    );
  });

  it("inspection template create/update send only DTO keys and checklist items without position", async () => {
    const checklistJson = JSON.stringify([
      { code: "C1", labelEn: "One", labelAm: "አንድ", required: true, position: 1 },
    ]);
    await createInspectionTemplateAction(
      {},
      formDataOf({
        code: "T1",
        nameEn: "T",
        nameAm: "ቲ",
        inspectionType: "FACILITY_AUDIT",
        checklistJson,
      }),
    );
    const created = mocks.createInspectionTemplate.mock.calls[0][1];
    expectPayloadWithinDto(created, OPENAPI_DTOS.CreateInspectionTemplateDto);
    expect(created.checklist[0]).not.toHaveProperty("position");
    expectPayloadWithinDto(
      created.checklist[0],
      OPENAPI_DTOS.InspectionTemplateItemDto,
    );

    await updateInspectionTemplateAction(
      "t1",
      {},
      formDataOf({
        nameEn: "T",
        nameAm: "ቲ",
        inspectionType: "ROUTINE",
        status: "INACTIVE",
        checklistJson,
      }),
    );
    expectPayloadWithinDto(
      mocks.updateInspectionTemplate.mock.calls[0][2],
      OPENAPI_DTOS.UpdateInspectionTemplateDto,
    );
  });

  it("createInspectionTemplateAction rejects pre-OpenAPI inspection types", async () => {
    const result = await createInspectionTemplateAction(
      {},
      formDataOf({
        code: "T1",
        nameEn: "T",
        nameAm: "ቲ",
        inspectionType: "FOLLOW_UP",
      }),
    );
    expect(result.errorKey).toBeDefined();
    expect(mocks.createInspectionTemplate).not.toHaveBeenCalled();
  });

  it("patchFieldOfficerStatusAction rejects statuses outside UpdateFieldOfficerStatusDto", async () => {
    const result = await patchFieldOfficerStatusAction(
      "f1",
      {},
      formDataOf({ status: "LOCKED", reason: "x" }),
    );
    expect(result.errorKey).toBeDefined();
    expect(mocks.patchFieldOfficerStatus).not.toHaveBeenCalled();
    await patchFieldOfficerStatusAction(
      "f1",
      {},
      formDataOf({ status: "ON_LEAVE", reason: "leave" }),
    );
    expectPayloadWithinDto(
      mocks.patchFieldOfficerStatus.mock.calls[0][2],
      OPENAPI_DTOS.UpdateFieldOfficerStatusDto,
    );
  });
});
