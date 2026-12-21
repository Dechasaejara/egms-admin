/**
 * Copied from the live OpenAPI document (EGMS Backend API 1.0).
 * Edit only when the gateway contract changes; tests compare feature schemas,
 * forms, and server actions against these values.
 */

export type OpenApiDto = {
  readonly properties: readonly string[];
  readonly required: readonly string[];
};

export const OPENAPI_DTOS = {
  CreateOrganizationDto: {
    properties: ["organizationType", "legalNameEn", "legalNameAm", "tradeNameEn", "tradeNameAm", "tin", "registrationNumber", "regionId", "zoneId", "woredaId", "kebeleId", "website", "contactEmail", "contactPhone"],
    required: ["organizationType", "legalNameEn", "legalNameAm", "tin"],
  },
  UpdateOrganizationDto: {
    properties: ["legalNameEn", "legalNameAm", "tradeNameEn", "tradeNameAm", "website", "contactEmail", "contactPhone"],
    required: [],
  },
  ReviewKycDto: {
    properties: ["notes", "provider", "documentObjectIds"],
    required: [],
  },
  CreateOrganizationMemberDto: {
    properties: ["username", "email", "phone", "firstName", "middleName", "lastName", "roleCode"],
    required: ["username", "firstName", "lastName", "roleCode"],
  },
  UpdateOrganizationMemberDto: {
    properties: ["status", "roleCode"],
    required: [],
  },
  CreateDistributionPartnerDto: {
    properties: ["code", "nameEn", "nameAm", "type", "regionId", "zoneId", "woredaId", "kebeleId", "addressLine1", "contactName", "contactPhone", "latitude", "longitude", "distributionRadiusKm"],
    required: ["code", "nameEn", "type", "regionId"],
  },
  SetDistributionPartnerStatusDto: {
    properties: ["status"],
    required: ["status"],
  },
  CreateFacilityDto: {
    properties: ["organizationId", "nameEn", "nameAm", "type", "regionId", "zoneId", "woredaId", "kebeleId", "addressLine1", "latitude", "longitude", "parentFacilityId", "distributionRadiusKm", "warehouses"],
    required: ["organizationId", "nameEn", "nameAm", "type", "regionId", "zoneId", "woredaId", "kebeleId"],
  },
  UpdateFacilityDto: {
    properties: ["nameEn", "nameAm", "addressLine1", "latitude", "longitude", "distributionRadiusKm"],
    required: [],
  },
  CreateProductionLineDto: {
    properties: ["lineCode", "name", "description"],
    required: ["lineCode", "name"],
  },
  UpdateProductionLineDto: {
    properties: ["name", "description"],
    required: [],
  },
  CreateProductionRunDto: {
    properties: ["productId", "plannedQuantity"],
    required: ["productId"],
  },
  UpdateProductionRunDto: {
    properties: ["plannedQuantity"],
    required: [],
  },
  CompleteProductionRunDto: {
    properties: ["actualQuantity"],
    required: ["actualQuantity"],
  },
  CreateProductDto: {
    properties: ["organizationId", "goodsCategoryId", "nameEn", "nameAm", "brandNameEn", "brandNameAm", "descriptionEn", "descriptionAm", "primaryUnitId", "manufacturerReference", "productionLineIds"],
    required: ["organizationId", "goodsCategoryId", "nameEn", "nameAm", "primaryUnitId"],
  },
  UpdateProductDto: {
    properties: ["nameEn", "nameAm", "brandNameEn", "brandNameAm", "descriptionEn", "descriptionAm", "productionLineIds"],
    required: [],
  },
  CreateProductVariantDto: {
    properties: ["code", "nameEn", "nameAm", "descriptionEn", "descriptionAm", "volume", "unitId", "sku", "gtin"],
    required: ["code", "nameEn", "nameAm"],
  },
  UpdateProductVariantDto: {
    properties: ["nameEn", "nameAm", "descriptionEn", "descriptionAm", "status", "volume", "sku", "gtin"],
    required: [],
  },
  CreateProductPackagingDto: {
    properties: ["level", "code", "unitsPerParent", "widthMm", "heightMm", "depthMm", "netWeightG", "grossWeightG"],
    required: ["level", "code"],
  },
  UpdateProductPackagingDto: {
    properties: ["unitsPerParent", "status", "widthMm", "heightMm", "depthMm", "netWeightG", "grossWeightG"],
    required: [],
  },
  CreateLicenseApplicationDto: {
    properties: ["organizationId", "licenseType", "facilityIds", "productIds"],
    required: ["organizationId", "licenseType"],
  },
  AttachLicenseDocumentsDto: {
    properties: ["documents"],
    required: ["documents"],
  },
  LicenseDocumentAttachmentDto: {
    properties: ["objectId", "documentType"],
    required: ["objectId", "documentType"],
  },
  ReviewLicenseDto: {
    properties: ["reason"],
    required: [],
  },
  CreateStampOrderDto: {
    properties: ["organizationId", "facilityId", "portId", "requestedDeliveryDate", "notes", "items"],
    required: ["organizationId", "items"],
  },
  StampOrderItemDto: {
    properties: ["productId", "markingTypeId", "productionLineId", "productVariantId", "requestedQty"],
    required: ["productId", "markingTypeId", "requestedQty"],
  },
  ReviewStampOrderDto: {
    properties: ["reason"],
    required: [],
  },
  StampTransitionDto: {
    properties: ["stampIds", "reason", "productionRunId"],
    required: ["stampIds"],
  },
  StampHoldDto: {
    properties: ["stampIds", "stampBatchId", "reason"],
    required: [],
  },
  CreateStampReturnDto: {
    properties: ["stampIds", "organizationId", "facilityId", "reasonCode", "reason"],
    required: ["stampIds", "organizationId", "reasonCode", "reason"],
  },
  RejectStampReturnDto: {
    properties: ["reason"],
    required: ["reason"],
  },
  CreateUserDto: {
    properties: ["username", "email", "phone", "firstName", "middleName", "lastName", "userType", "organizationId", "preferredLanguageId"],
    required: ["username", "email", "firstName", "lastName", "userType"],
  },
  UpdateUserDto: {
    properties: ["username", "email", "phone", "firstName", "middleName", "lastName", "userType", "organizationId", "preferredLanguageId"],
    required: [],
  },
  AssignRolesDto: {
    properties: ["roleIds", "organizationId"],
    required: ["roleIds"],
  },
  CreateFieldOfficerDto: {
    properties: ["username", "email", "phone", "firstName", "middleName", "lastName", "preferredLanguageId"],
    required: ["username", "email", "firstName", "lastName"],
  },
  UpdateFieldOfficerStatusDto: {
    properties: ["status", "reason"],
    required: ["status"],
  },
  CreateUidPolicyDto: {
    properties: ["code", "nameEn", "nameAm", "organizationId", "productId", "markingTypeId", "priority", "template", "validationRegex", "minLength", "maxLength", "components"],
    required: ["code", "nameEn", "nameAm", "template", "components"],
  },
  UidComponentDto: {
    properties: ["position", "type", "literalValue", "sequenceKey", "width", "dateFormat", "paddingCharacter", "checksumAlgorithm"],
    required: ["position", "type"],
  },
  PreviewUidPolicyDto: {
    properties: ["organizationCode", "productCode", "facilityCode", "markingTypeCode", "count"],
    required: ["organizationCode", "productCode", "facilityCode", "markingTypeCode"],
  },
  GenerateUidBatchDto: {
    properties: ["stampBatchId", "serializationRuleId", "quantity"],
    required: ["stampBatchId"],
  },
  AssignComplianceCaseDto: {
    properties: ["officerUserId"],
    required: ["officerUserId"],
  },
  CloseComplianceCaseDto: {
    properties: ["reason"],
    required: [],
  },
  ResolveComplianceCaseDto: {
    properties: ["resolution"],
    required: ["resolution"],
  },
  UpdateSuspiciousReportDto: {
    properties: ["status"],
    required: ["status"],
  },
  CreateInspectionTemplateDto: {
    properties: ["code", "nameEn", "nameAm", "inspectionType", "checklist", "isDefault"],
    required: ["code", "nameEn", "nameAm", "inspectionType", "checklist"],
  },
  UpdateInspectionTemplateDto: {
    properties: ["nameEn", "nameAm", "checklist", "isDefault", "status"],
    required: [],
  },
  InspectionTemplateItemDto: {
    properties: ["code", "labelEn", "labelAm", "required"],
    required: ["code", "labelEn", "labelAm", "required"],
  },
  CreateFacilityWarehouseDto: {
    properties: ["nameEn", "nameAm", "regionId", "zoneId", "woredaId", "kebeleId", "addressLine1", "latitude", "longitude", "distributionRadiusKm"],
    required: ["nameEn", "nameAm", "regionId", "zoneId", "woredaId", "kebeleId"],
  },
} as const satisfies Record<string, OpenApiDto>;

export type OpenApiDtoName = keyof typeof OPENAPI_DTOS;

export const OPENAPI_ENUMS = {
  "CreateUserDto.userType": ["PLATFORM_ADMIN", "TAX_AUTHORITY", "FIELD_OFFICER", "ORGANIZATION_USER", "CITIZEN"],  // pragma: allowlist secret
  "UpdateUserDto.userType": ["PLATFORM_ADMIN", "TAX_AUTHORITY", "FIELD_OFFICER", "ORGANIZATION_USER", "CITIZEN"],  // pragma: allowlist secret
  "UpdateFieldOfficerStatusDto.status": ["ACTIVE", "ON_LEAVE", "SUSPENDED", "DEACTIVATED"],
  "CreateOrganizationDto.organizationType": ["MANUFACTURER", "IMPORTER"],
  "UpdateOrganizationMemberDto.status": ["ACTIVE", "SUSPENDED"],
  "CreateDistributionPartnerDto.type": ["DISTRIBUTOR", "AGENT"],
  "SetDistributionPartnerStatusDto.status": ["ACTIVE", "SUSPENDED", "ARCHIVED"],
  "CreateFacilityDto.type": ["MANUFACTURING", "WAREHOUSE", "IMPORT_POINT", "EXPORT_POINT", "CUSTOMS", "DISTRIBUTION", "RETAIL", "OFFICE", "OTHER"],
  "UpdateProductVariantDto.status": ["DRAFT", "PENDING_APPROVAL", "ACTIVE", "SUSPENDED", "DISCONTINUED", "REJECTED"],
  "CreateProductPackagingDto.level": ["UNIT", "PRIMARY_PACKAGE", "CASE", "CARTON", "PALLET", "MASTER_CARTON", "OTHER"],
  "UpdateProductPackagingDto.status": ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"],
  "CreateLicenseApplicationDto.licenseType": ["MANUFACTURING", "IMPORT", "EXPORT", "DISTRIBUTION", "WHOLESALE", "RETAIL", "WAREHOUSE", "SPECIAL", "OTHER"],
  "UidComponentDto.type": ["FIXED_TEXT", "ORGANIZATION_CODE", "PRODUCT_CODE", "MARKING_TYPE_CODE", "FACILITY_CODE", "DATE", "SEQUENCE", "CHECK_DIGIT"],
  "CreateStampReturnDto.reasonCode": ["UNUSED_SURPLUS", "DAMAGED_UNUSED", "PRINTING_DEFECT", "EXPIRED_UNUSED", "MISALIGNED", "WRONG_PRODUCT", "PRODUCT_DAMAGED", "PRODUCT_DESTROYED", "QUALITY_REJECT", "RECALL_UNSOLD"],
  "UpdateSuspiciousReportDto.status": ["RECEIVED", "TRIAGED", "LINKED_TO_CASE", "RESOLVED", "DISMISSED"],
  "CreateInspectionDto.inspectionType": ["ROUTINE", "COMPLIANCE_FOLLOW_UP", "SUSPICIOUS_MARKING", "FACILITY_AUDIT"],
  "CreateInspectionTemplateDto.inspectionType": ["ROUTINE", "COMPLIANCE_FOLLOW_UP", "SUSPICIOUS_MARKING", "FACILITY_AUDIT"],
  "UpdateInspectionTemplateDto.status": ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"],
  "ProposeEnforcementDto.actionType": ["WARNING", "FINE", "SUSPENSION", "REVOCATION", "SEIZURE", "DESTRUCTION", "CORRECTIVE_ACTION", "OTHER"],
  "SubmitInspectionDto.outcome": ["COMPLIANT", "NON_COMPLIANT", "INCONCLUSIVE"],
  "UpsertComplianceRuleDto.severity": ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
  "FieldAssignmentTodoInputDto.type": ["FACILITY_INSPECTION", "AREA_WALK", "FOLLOW_UP", "CUSTOM"],
} as const;

export const OPENAPI_STAMP_TRANSITION_PATHS = {
  StampTransitionDto: [
    "activate",
    "affix",
    "allocate",
    "cancel",
    "deliver",
    "destroy",
    "in-market",
    "quarantine",
    "release-quarantine",
    "revoke",
  ],
  StampHoldDto: ["recall", "seize"],
} as const;
