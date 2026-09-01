export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  correlationId?: string;
  timestamp?: string;
};

export type PageInfo = {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type Paginated<T> = {
  data: T[];
  pageInfo: PageInfo;
};

export const USER_TYPES = [
  "PLATFORM_ADMIN",
  "TAX_AUTHORITY",
  "FIELD_OFFICER",
  "ORGANIZATION_USER",
  "CITIZEN",
] as const;
export type UserType = (typeof USER_TYPES)[number];

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  userType: string;
  status?: string;
  roles?: Array<string | { id: string; code?: string; name?: string }>;
  permissions?: string[];
  organizationId?: string;
  organizations?: { id: string; organizationId?: string; name?: string }[];
  preferredLanguageId?: string;
};

export type UserSessionInfo = {
  id: string;
  deviceName?: string;
  ipAddress?: string;
  createdAt?: string;
  lastSeenAt?: string;
  expiresAt?: string;
};

export type OrganizationMember = {
  id: string;
  userId: string;
  organizationId?: string;
  roleCode?: string;
  status?: string;
  user?: AuthUser;
};

export type LicenseType = {
  code?: string;
  id?: string;
  nameEn?: string;
  nameAm?: string;
  name?: string;
  labelEn?: string;
  labelAm?: string;
};

export const LICENSE_TYPE_CODES = [
  "MANUFACTURING",
  "IMPORT",
  "EXPORT",
  "DISTRIBUTION",
  "WHOLESALE",
  "RETAIL",
  "WAREHOUSE",
  "SPECIAL",
  "OTHER",
] as const;

export type LicenseTypeCode = (typeof LICENSE_TYPE_CODES)[number];

export type LicenseApplication = {
  id: string;
  organizationId: string;
  licenseType?: string;
  status?: string;
  facilityIds?: string[];
  productIds?: string[];
  createdAt?: string;
  updatedAt?: string;
  reason?: string;
};

export type IssuedLicense = {
  id: string;
  organizationId: string;
  applicationId?: string;
  licenseType?: string;
  licenseNumber?: string;
  status?: string;
  issuedAt?: string;
  expiresAt?: string;
};

export type UidComponent = {
  position: number;
  type: string;
  literalValue?: string;
  sequenceKey?: string;
  width?: number;
  dateFormat?: string;
  paddingCharacter?: string;
  checksumAlgorithm?: string;
};

export type UidPolicy = {
  id: string;
  code: string;
  nameEn: string;
  nameAm?: string;
  status?: string;
  template?: string;
  validationRegex?: string;
  minLength?: number;
  maxLength?: number;
  priority?: number;
  organizationId?: string;
  productId?: string;
  markingTypeId?: string;
  components?: UidComponent[];
  approvedAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type UidValidationResult = {
  valid?: boolean;
  errors?: string[] | { message?: string }[];
  id?: string;
  status?: string;
};

export type UidBatch = {
  id: string;
  status?: string;
  stampBatchId?: string;
  serializationRuleId?: string;
  quantity?: number;
  createdAt?: string;
};

export type AuditEvent = {
  id: string;
  actorType?: string;
  outcome?: string;
  actorUserId?: string;
  organizationId?: string;
  action?: string;
  resourceType?: string;
  resourceId?: string;
  createdAt?: string;
  timestamp?: string;
  message?: string;
};

export const STAMP_RETURN_REASON_CODES = [
  "UNUSED_SURPLUS",
  "DAMAGED_UNUSED",
  "PRINTING_DEFECT",
  "EXPIRED_UNUSED",
  "MISALIGNED",
  "WRONG_PRODUCT",
  "PRODUCT_DAMAGED",
  "PRODUCT_DESTROYED",
  "QUALITY_REJECT",
  "RECALL_UNSOLD",
] as const;
export type StampReturnReasonCode = (typeof STAMP_RETURN_REASON_CODES)[number];

export type StampReturn = {
  id: string;
  stampId?: string;
  stampIds?: string[];
  organizationId: string;
  facilityId?: string;
  status?: string;
  reason?: string;
  reasonCode?: StampReturnReasonCode | string;
};

export type VerificationResult = {
  identifier?: string;
  status?: string;
  outcome?: string;
  genuine?: boolean;
  stamp?: { id: string; uid?: string; status?: string };
  message?: string;
};

export type SuspiciousReport = {
  id: string;
  publicReference?: string;
  identifier?: string;
  status?: string;
  reason?: string;
  description?: string;
  createdAt?: string;
};

export type VerificationRiskConfig = {
  scanCountThreshold: number;
  scanCountWindowMinutes: number;
  distanceThresholdKm: number;
  travelWindowMinutes: number;
  maxTravelSpeedKmh: number;
  severity: string;
};

export type VerificationAnalytics = {
  scanCount?: number;
  reportCount?: number;
  channels?: Record<string, number>;
  [key: string]: unknown;
};

export type ComplianceAlert = {
  id: string;
  status?: string;
  severity?: string;
  title?: string;
  message?: string;
  createdAt?: string;
};

export type ComplianceCase = {
  id: string;
  status?: string;
  assignedOfficerUserId?: string;
  resolution?: string;
  createdAt?: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
};

export type LoginResult = {
  user?: AuthUser;
  tokens?: AuthTokens;
  mfaRequired?: boolean;
  mfaToken?: string;
};

export const ORGANIZATION_TYPES = [
  "MANUFACTURER",
  "IMPORTER",
  "DISTRIBUTOR",
  "WHOLESALER",
  "RETAILER",
  "CUSTOMS_OPERATOR",
  "GOVERNMENT_ENTITY",
  "SERVICE_PROVIDER",
  "OTHER",
] as const;
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export const FACILITY_TYPES = [
  "MANUFACTURING",
  "WAREHOUSE",
  "IMPORT_POINT",
  "EXPORT_POINT",
  "CUSTOMS",
  "DISTRIBUTION",
  "RETAIL",
  "OFFICE",
  "OTHER",
] as const;
export type FacilityType = (typeof FACILITY_TYPES)[number];

export type Organization = {
  id: string;
  organizationType: OrganizationType;
  legalNameEn: string;
  legalNameAm?: string;
  tradeNameEn?: string;
  tradeNameAm?: string;
  tin: string;
  registrationNumber?: string;
  status?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  kebeleId?: string;
};

export type Facility = {
  id: string;
  organizationId: string;
  nameEn: string;
  nameAm?: string;
  type: FacilityType;
  status?: string;
  addressLine1?: string;
  latitude?: number;
  longitude?: number;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  kebeleId?: string;
  code?: string;
};

export type ProductVariant = {
  id: string;
  code: string;
  nameEn: string;
  nameAm?: string;
  sku?: string;
  gtin?: string;
  volume?: number;
  unitId?: string;
  status?: string;
};

export type ProductPackaging = {
  id: string;
  level: string;
  code: string;
  unitsPerParent?: number;
  status?: string;
};

export type Product = {
  id: string;
  organizationId: string;
  goodsCategoryId: string;
  nameEn: string;
  nameAm?: string;
  brandNameEn?: string;
  brandNameAm?: string;
  descriptionEn?: string;
  descriptionAm?: string;
  primaryUnitId?: string;
  manufacturerReference?: string;
  exciseRate?: number;
  status?: string;
  variants?: ProductVariant[];
  packaging?: ProductPackaging[];
  goodsCategory?: ReferenceItem;
  primaryUnit?: UnitOfMeasure;
};

export type StampOrderItem = {
  id?: string;
  productId: string;
  markingTypeId: string;
  requestedQty: number;
  product?: Product;
  markingType?: ReferenceItem;
  batches?: StampBatch[];
};

export type StampOrder = {
  id: string;
  organizationId: string;
  facilityId: string;
  orderNumber?: string;
  status?: string;
  requestedDeliveryDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  items?: StampOrderItem[];
  facility?: Facility;
  batches?: StampBatch[];
};

export type StampBatch = {
  id: string;
  batchNumber?: string;
  status?: string;
  quantity?: number;
  issuedQuantity?: number;
  stampOrderId?: string;
  stampOrderItemId?: string;
  productId?: string;
  markingTypeId?: string;
  serializationRuleId?: string;
  createdAt?: string;
  expiresAt?: string;
};

export type Stamp = {
  id: string;
  uid?: string;
  status?: string;
  batchId?: string;
  productId?: string;
  facilityId?: string;
  organizationId?: string;
  returnId?: string;
  activatedAt?: string;
  affixedAt?: string;
  createdAt?: string;
};

export type ReferenceItem = {
  id: string;
  code: string;
  nameEn: string;
  nameAm?: string;
  descriptionEn?: string | null;
  descriptionAm?: string | null;
  status?: string;
  isExciseable?: boolean;
  parentId?: string | null;
};

export type UnitOfMeasure = ReferenceItem & {
  symbol?: string;
  decimalScale?: number;
};

export type GeoNode = {
  id: string;
  code: string;
  nameEn: string;
  nameAm?: string;
  status?: string;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type AdminRole = {
  id: string;
  code: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  status?: string;
  permissions?: AdminPermission[];
  permissionIds?: string[];
};

export type AdminPermission = {
  id: string;
  code: string;
  name: string;
  resource?: string;
  action?: string;
  description?: string;
  isSensitive?: boolean;
};

export type FeatureFlag = {
  id?: string;
  key: string;
  status: "ENABLED" | "DISABLED" | "ROLLOUT" | string;
  rolloutPercent?: number;
  environment?: string;
  targetingRules?: Record<string, unknown> | null;
};

export type SystemConfig = {
  id?: string;
  key: string;
  value?: unknown;
  environment?: string;
  description?: string;
  isSensitive?: boolean;
  version?: number;
  redacted?: boolean;
};

export type ConfigRevision = {
  id?: string;
  version: number;
  value?: unknown;
  createdAt?: string;
};

export type WorkflowDefinition = {
  id?: string;
  code: string;
  name: string;
  entityType: string;
  definition?: unknown;
  isActive?: boolean;
};

export type WorkflowInstance = {
  id: string;
  workflowCode?: string;
  entityType?: string;
  status?: string;
  createdAt?: string;
};

export type JobSchedule = {
  id?: string;
  jobCode: string;
  cron: string;
  timezone?: string;
  enabled?: boolean;
};

export type ReportJob = {
  id: string;
  status?: string;
  jobCode?: string;
  createdAt?: string;
};

export type ExternalSystem = {
  id: string;
  code: string;
  name: string;
  type: string;
  baseUrl?: string;
  enabled?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
  credentials?: Array<{
    credentialType?: string;
    active?: boolean;
    validFrom?: string;
    validTo?: string;
  }>;
};

export type NotificationTemplate = {
  id?: string;
  code: string;
  name: string;
  channel: string;
  languageId: string;
  subject?: string;
  body: string;
  status?: string;
};

export type AdminReferenceRow = ReferenceItem & {
  name?: string;
  nativeName?: string;
  symbol?: string;
  decimalScale?: number;
  isPublic?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
};

export const EXTERNAL_SYSTEM_TYPES = [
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

export const NOTIFICATION_CHANNELS = [
  "SMS",
  "EMAIL",
  "PUSH",
  "USSD",
  "IN_APP",
] as const;

export const FEATURE_FLAG_STATUSES = ["ENABLED", "DISABLED", "ROLLOUT"] as const;

export const ADMIN_REFERENCE_RESOURCES = [
  "regions",
  "zones",
  "woredas",
  "kebeles",
  "goods-categories",
  "marking-types",
  "units-of-measure",
  "languages",
] as const;

export type AdminReferenceResource = (typeof ADMIN_REFERENCE_RESOURCES)[number];

export type AdminDashboard = {
  generatedAt?: string;
  asOf?: string;
  timestamp?: string;
  status?: string;
  health?: Record<string, unknown>;
  systemHealth?: Record<string, unknown>;
  counts?: Record<string, number | Record<string, number>>;
  totals?: Record<string, number | Record<string, number>>;
  queues?: Record<string, number | Record<string, number>>;
  [key: string]: unknown;
};
