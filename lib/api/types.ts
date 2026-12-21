export type ApiErrorBody = {
  code: string;
  message: string;
  details?: unknown;
  traceId?: string;
};

export type ApiFailureEnvelope = {
  success: false;
  error: ApiErrorBody;
  correlationId?: string;
  timestamp?: string;
};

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
  accountProvider?: "LOCAL" | "OIDC" | string;
  failedLoginCount?: number;
  lockedUntil?: string | null;
  updatedAt?: string;
  roles?: Array<string | { id: string; code?: string; name?: string }>;
  permissions?: string[];
  organizationId?: string | null;
  organizations?: { id: string; organizationId?: string; name?: string }[];
  memberships?: AuthMembership[];
  preferredLanguageId?: string;
  mustChangePassword?: boolean;
  /** OIDC subject when linked to the organization identity provider (wave 8). */
  externalSubject?: string | null;
};

export type UnlockUserLoginResult = {
  id: string;
  username: string;
  accountProvider: string;
  failedLoginCount: number;
  lockedUntil: string | null;
  updatedAt: string;
  wasLocked: boolean;
};

/** Wave 10 — create / reset-password one-time password payload (shown once). */
export type TemporaryPasswordResult = AuthUser & {
  temporaryPassword?: string;
  temporaryPasswordExpiresAt?: string | null;
  /** @deprecated Prefer `temporaryPassword`. */
  tempPassword?: string;
};

export type StorageUploadInit = {
  objectId: string;
  status: string;
  provider?: string;
  upload: {
    url: string;
    method: string;
    headers: Record<string, string>;
    expiresAt?: string;
  };
};

export type StorageObject = {
  id: string;
  objectId?: string;
  fileName?: string;
  contentType?: string;
  status?: string;
  resourceType?: string;
  resourceId?: string;
  createdAt?: string;
};

export type UserSessionInfo = {
  id: string;
  deviceName?: string;
  ipAddress?: string;
  createdAt?: string;
  lastSeenAt?: string;
  expiresAt?: string;
};

export const RECORD_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "ARCHIVED",
  "DELETED",
] as const;
export type RecordStatus = (typeof RECORD_STATUSES)[number];

export const ORGANIZATION_MEMBER_STATUSES = ["ACTIVE", "SUSPENDED"] as const;
export type OrganizationMemberStatus = (typeof ORGANIZATION_MEMBER_STATUSES)[number];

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
  generatedCount?: number;
  marksReady?: number;
  failureReason?: string | null;
  queued?: boolean;
  createdAt?: string;
};

export type StampMarkRow = {
  uid?: string | null;
  qrPayload?: string | null;
  dotBitsBase64?: string | null;
  pitchMm?: number;
};

export type StampMark = StampMarkRow & {
  id?: string;
  stampId?: string;
  profile?: string;
  keyVersion?: number;
  generatedAt?: string;
  svg?: string | null;
};

export type DotcodeStatus = {
  mode?: string;
  issuance?: string;
  nodeEnv?: string;
  labAllowed?: boolean;
  hsmReady?: boolean;
  keysFromEnv?: boolean;
  syncGenerateCap?: number;
  /** Wave 9 — printed QR mode; true = ~62-char EGMS1 payload, false = 22-char stamp token. */
  offlineQrVerify?: boolean;
};

export type PaymentLine = {
  productId?: string;
  stampCount?: number;
  unitPrice?: number | string;
  amount?: number | string;
};

export type PaymentIntent = {
  id: string;
  organizationId?: string;
  amount?: number | string;
  currency?: string;
  status?: string;
  provider?: string;
  providerReference?: string | null;
  notes?: string | null;
  createdAt?: string;
  metadata?: {
    stampCount?: number;
    periodKey?: string;
    periodStart?: string;
    periodEnd?: string;
    cadence?: string;
    lines?: PaymentLine[];
  };
};

export type UsageInvoiceRun = {
  periodKey?: string;
  cadence?: string;
  created?: number;
  skipped?: number;
};

export type StampReconciliation = {
  id: string;
  organizationId?: string;
  status?: string;
  periodKey?: string;
  cadence?: string;
  declaredIssued?: number | string;
  used?: number | string;
  returned?: number | string;
  destroyed?: number | string;
  outstanding?: number | string;
  variance?: number | string;
  notes?: string | null;
};

export type EdgeGateway = {
  id: string;
  organizationId?: string;
  facilityId?: string;
  gatewayCode?: string;
  hardwareSerial?: string;
  status?: string;
  lastSeenAt?: string | null;
  operatingMode?: string | null;
  deviceKey?: string;
};

export type EdgeDevice = {
  id: string;
  organizationId?: string;
  facilityId?: string;
  edgeGatewayId?: string | null;
  productionLineId?: string | null;
  deviceCode?: string;
  type?: string;
  status?: string;
  lastSeenAt?: string | null;
  deviceKey?: string;
};

export type IntegrationRequest = {
  id: string;
  operation?: string;
  status?: string;
  correlationId?: string;
  idempotencyKey?: string;
  systemCode?: string;
  createdAt?: string;
  error?: string | null;
};

export type FactoryDevice = {
  id: string;
  facilityId?: string;
  deviceCode?: string;
  printerClass?: "LINE" | "HANDHELD" | string;
  status?: string;
  deviceKey?: string;
};

/** Factory device monitor — docs/wave 2/24-device-monitor (2).md */
export type DeviceMonitorTelemetry = {
  reportedState?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  reportedAt?: string | null;
  consumablePercent?: number | null;
  deviceQueueDepth?: number | null;
};

export type DeviceMonitorPrintCodeStats = {
  acceptedToday?: number;
  acceptedAllTime?: number;
  rejected?: number;
  returnedToPool?: number;
  inProgress?: number;
  lineQueue?: number;
};

export type DeviceMonitorPrintBatchStats = {
  timedOut?: number;
};

export type DeviceMonitorPrintRunState = {
  active?: boolean | null;
  request?: string | null;
};

/** docs/wave 2/24-device-monitor (2).md — nested print on printers only */
export type DeviceMonitorPrintStats = {
  codes?: DeviceMonitorPrintCodeStats;
  batches?: DeviceMonitorPrintBatchStats;
  run?: DeviceMonitorPrintRunState;
  recentPulls?: unknown[];
  /** Legacy flat shape (pre–wave-2 gateways); prefer codes/batches/run */
  acceptedToday?: number;
  acceptedAllTime?: number;
  inProgress?: number;
  lineQueue?: number;
  rejected?: number;
  failed?: number;
  expired?: number;
  returnedToPool?: number;
  timedOut?: number;
};

export type DeviceMonitorRow = {
  id: string;
  deviceCode?: string;
  type?: string;
  printerClass?: string;
  /** When false, finished prints auto-activate (super_admin only toggle). */
  printConfirmationRequired?: boolean;
  status?: string;
  presence?: string;
  lastSeenAt?: string | null;
  organization?: {
    id: string;
    organizationCode?: string;
    legalNameEn?: string;
    legalNameAm?: string;
    tin?: string;
  };
  facility?: { id: string; nameEn?: string; nameAm?: string };
  productionLines?: Array<{
    id: string;
    nameEn?: string;
    nameAm?: string;
    lineQueue?: number;
    physicalProfileStatus?: string;
    physicalProfileId?: string;
    profileId?: string;
  }>;
  telemetry?: DeviceMonitorTelemetry;
  print?: DeviceMonitorPrintStats;
};

export type DeviceMonitorListMeta = {
  offlineAfterSeconds?: number;
  printedTodayTimeZone?: string;
};

export type PrintReconciliation = {
  inPool?: number | string;
  pulledPending?: number | string;
  acceptedByClass?: Record<string, number | string>;
  rejected?: number | string;
  leftover?: number | string;
  perDevicePulls?: Array<{
    deviceId?: string;
    deviceCode?: string;
    pulls?: number | string;
  }>;
  /** Earliest open pull expiry when the gateway sends it (factory print doc 17). */
  pendingPullExpiresAt?: string | null;
  pullTtlSeconds?: number;
  openPools?: Array<{
    id: string;
    productionLineId?: string;
    status?: string;
  }>;
};

export type DistributionPartner = {
  id: string;
  organizationId?: string;
  code?: string;
  nameEn?: string;
  nameAm?: string;
  type?: string;
  status?: string;
  regionId?: string;
  addressLine1?: string;
  latitude?: number | null;
  longitude?: number | null;
  distributionRadiusKm?: number | null;
};

export type ProductionLineBoardRow = {
  id?: string;
  productionLineId?: string;
  nameEn?: string;
  nameAm?: string;
  operationalStatus?: string;
  lastHeartbeatAt?: string | null;
  remainingPrintable?: string | number;
  faultMessage?: string | null;
  facility?: { id?: string; nameEn?: string; nameAm?: string };
  currentRun?: { id?: string; status?: string } | null;
  pendingSwitch?: {
    id?: string;
    mode?: string;
    status?: string;
    afterCount?: string;
  } | null;
  /** docs/wave/16-production-line-operations.md */
  maintenanceTag?: MaintenanceTag | null;
  /** @deprecated gateway may still send until migration completes */
  changeoverTag?: MaintenanceTag | null;
};

export type MaintenanceTag = {
  alignment?: "WITHIN" | "OUTSIDE" | "NONE" | string;
  window?: {
    id?: string;
    scope?: "LINE" | "FACILITY" | "ORGANIZATION" | string;
    startsAt?: string;
    endsAt?: string;
    durationMinutes?: number;
  } | null;
};

export type PlatformMode = "NORMAL" | "NOTICE" | "DEGRADED" | "READ_ONLY" | "MAINTENANCE" | string;

export type PlatformNotice = {
  mode?: PlatformMode;
  title?: string;
  message?: string;
  endsAt?: string | null;
};

export type PlatformStatus = {
  mode: PlatformMode;
  title?: string;
  message?: string;
  restrictsWrites?: boolean;
  endsAt?: string | null;
  notices?: PlatformNotice[];
};

export type ScheduleRecurrence = "ONCE" | "DAILY" | "WEEKLY" | "EVERY_N_DAYS";

export type ScheduleWindow = {
  id: string;
  kind?: "CIP" | "MAINTENANCE" | "CHANGEOVER" | string;
  recurrence?: ScheduleRecurrence | string;
  intervalDays?: number | null;
  organizationId?: string;
  facilityId?: string | null;
  productionLineId?: string | null;
  startsAt: string;
  endsAt?: string | null;
  durationMinutes?: number;
  notes?: string | null;
  status?: string;
  scope?: string;
  organization?: { id?: string; legalNameEn?: string; legalNameAm?: string };
  facility?: { id?: string; nameEn?: string; nameAm?: string };
  productionLine?: { id?: string; name?: string; nameEn?: string; nameAm?: string };
  _count?: { broadcasts?: number };
};

export type BroadcastModeOption = {
  mode?: string;
  code?: string;
  value?: string;
  summary?: string;
  description?: string;
  requiresEnd?: boolean;
};

export type BroadcastAudienceOption = {
  audience?: string;
  code?: string;
  value?: string;
  summary?: string;
  description?: string;
};

export type BroadcastOptions = {
  modes?: Array<BroadcastModeOption | string>;
  audiences?: Array<BroadcastAudienceOption | string>;
  upcomingCipWindows?: ScheduleWindow[];
  upcomingMaintenanceWindows?: ScheduleWindow[];
  /** @deprecated use upcomingMaintenanceWindows */
  upcomingChangeoverWindows?: ScheduleWindow[];
};

export type Broadcast = {
  id: string;
  title: string;
  message: string;
  mode: string;
  audience: string;
  status?: string;
  startsAt: string;
  endsAt?: string | null;
  durationMinutes?: number | null;
  cipWindowId?: string | null;
  maintenanceWindowId?: string | null;
  /** @deprecated use maintenanceWindowId */
  changeoverWindowId?: string | null;
  organizationIds?: string[];
  notifiedCount?: number;
};

export type TraceEntity = {
  id: string;
  entityType?: string;
  externalIdentifier?: string;
  status?: string;
  facilityId?: string | null;
};

export type Shipment = {
  id: string;
  status?: string;
  reference?: string;
  sourceFacilityId?: string | null;
  destinationFacilityId?: string | null;
};

export type StampTimelineEntry = {
  id?: string;
  eventType?: string;
  type?: string;
  status?: string;
  at?: string;
  createdAt?: string;
  occurredAt?: string;
  note?: string;
  summary?: string;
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
  ipAddress?: string;
  userAgent?: string;
  correlationId?: string;
};

export type AuditQueryWindow = {
  from: string;
  to: string;
};

export type AuditEventsPage = Paginated<AuditEvent> & {
  queryWindow?: AuditQueryWindow;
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

/** Raw gateway payload — prefer `normalizeVerificationAnalytics`. */
export type VerificationAnalytics = {
  days?: number;
  totalScans?: number;
  scanCount?: number;
  uniqueUids?: number;
  uniqueUidCount?: number;
  suspiciousCount?: number;
  citizenReportCount?: number;
  reportCount?: number;
  channels?: Record<string, number> | Array<{ channel?: string; count?: number }>;
  recentScans?: unknown[];
  recentLocations?: unknown[];
  [key: string]: unknown;
};

/** Raw `GET /analytics/scans` payload — prefer `normalizeScanVolume`. */
export type ScanAnalyticsVolume = {
  days?: number;
  day?: string;
  daily?: unknown[];
  hourly?: unknown[];
  byChannel?: unknown;
  byResult?: unknown;
  [key: string]: unknown;
};

export type ComplianceAlert = {
  id: string;
  status?: string;
  severity?: string;
  title?: string;
  message?: string;
  ruleCode?: string;
  stampId?: string;
  caseId?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ComplianceCase = {
  id: string;
  status?: string;
  assignedOfficerUserId?: string;
  resolution?: string;
  alertId?: string;
  title?: string;
  createdAt?: string;
  updatedAt?: string;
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

export type AuthMembership = {
  organizationId: string;
  roleCode?: string;
  roles?: string[];
  status?: string;
  organization?: {
    id: string;
    organizationCode?: string;
    organizationType?: string;
    legalNameEn?: string;
    legalNameAm?: string | null;
    tradeNameEn?: string | null;
    tradeNameAm?: string | null;
    status?: string;
  };
};

export const ORGANIZATION_TYPES = ["MANUFACTURER", "IMPORTER"] as const;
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
  organizationCode?: string;
  legalNameEn: string;
  legalNameAm?: string;
  tradeNameEn?: string;
  tradeNameAm?: string;
  tin: string;
  registrationNumber?: string;
  status?: string;
  kycStatus?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  regionId?: string;
  zoneId?: string;
  woredaId?: string;
  kebeleId?: string;
  createdAt?: string;
  kycVerifiedAt?: string;
  approvedAt?: string;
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
  productionLines?: ProductionLine[];
};

export type ProductionLine = {
  id: string;
  facilityId: string;
  lineCode: string;
  name: string;
  description?: string;
  status?: string;
  commissionedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  productIds?: string[];
  products?: { id: string }[];
};

export type ProductionRun = {
  id: string;
  productionLineId: string;
  productId: string;
  runNumber?: string;
  status?: string;
  plannedQuantity?: number;
  actualQuantity?: number;
  startAt?: string;
  endAt?: string;
  createdAt?: string;
  updatedAt?: string;
  product?: Pick<Product, "id" | "nameEn" | "nameAm">;
};

export type ProductionRunReconciliation = {
  plannedQuantity?: number;
  actualQuantity?: number;
  markedQuantity?: number;
  productionVariance?: number;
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

export const PACKAGING_LEVELS = [
  "UNIT",
  "PRIMARY_PACKAGE",
  "CASE",
  "CARTON",
  "PALLET",
  "MASTER_CARTON",
  "OTHER",
] as const;

export type PackagingLevel = (typeof PACKAGING_LEVELS)[number];

export type ProductPackaging = {
  id: string;
  level: PackagingLevel | string;
  code: string;
  unitsPerParent?: number;
  widthMm?: number;
  heightMm?: number;
  depthMm?: number;
  netWeightG?: number;
  grossWeightG?: number;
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
  productionLineId?: string;
  productVariantId?: string;
  product?: Product;
  markingType?: ReferenceItem;
  productionLine?: Pick<ProductionLine, "id" | "name" | "lineCode">;
  productVariant?: Pick<ProductVariant, "id" | "code" | "nameEn" | "nameAm">;
  batches?: StampBatch[];
};

export type StampOrderAutoGenerationBatch = {
  stampBatchId: string;
  status?: string;
  jobId?: string;
  generationIds?: string[];
  message?: string;
};

export type StampOrderAutoGeneration = {
  enabled?: boolean;
  serializationRuleId?: string;
  status?: "DISABLED" | "COMPLETED" | "PARTIAL";
  message?: string;
  batches?: StampOrderAutoGenerationBatch[];
};

export type StampOrder = {
  id: string;
  organizationId: string;
  facilityId?: string;
  portId?: string;
  orderNumber?: string;
  status?: string;
  requestedDeliveryDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  items?: StampOrderItem[];
  facility?: Facility;
  port?: ReferenceItem;
  batches?: StampBatch[];
  autoGeneration?: StampOrderAutoGeneration;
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
  uidGenerationBatchId?: string;
  createdAt?: string;
  expiresAt?: string;
};

export type Stamp = {
  id: string;
  uid?: string;
  status?: string;
  batchId?: string;
  /** UID generation job that should have signed the EGMS-DOT mark. */
  generationBatchId?: string;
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
  isOrganizational?: boolean;
  status?: string;
  /** Wave 9 role detail — objects, codes, or join rows; normalize via `role-permissions`. */
  permissions?: AdminPermission[] | string[] | unknown[];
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

export type ExciseTariff = {
  id: string;
  goodsCategoryId: string;
  goodsCategory?: {
    id?: string;
    code?: string;
    nameEn?: string;
    nameAm?: string;
  };
  rate: number;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type ComplianceRule = {
  code: string;
  name?: string;
  category?: string;
  severity?: string;
  expression?: Record<string, unknown> | null;
  enabled?: boolean;
};

export const INSPECTION_TYPES = [
  "ROUTINE",
  "FOLLOW_UP",
  "ENFORCEMENT",
  "COMPLIANCE",
  "PRE_LICENSE",
  "SPECIAL",
] as const;
export type InspectionType = (typeof INSPECTION_TYPES)[number];

export type InspectionChecklistItem = {
  code?: string;
  labelEn: string;
  labelAm?: string;
  required?: boolean;
  position?: number;
};

export type InspectionTemplate = {
  id: string;
  code?: string;
  nameEn: string;
  nameAm?: string;
  inspectionType: InspectionType | string;
  version?: number;
  isDefault?: boolean;
  status?: string;
  checklist?: InspectionChecklistItem[];
  deletedAt?: string | null;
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
  reportCode?: string;
  jobCode?: string;
  format?: string;
  createdAt?: string;
  completedAt?: string;
  expiresAt?: string;
  downloadUrl?: string;
  error?: string;
};

export type ReportDefinition = {
  code: string;
  name?: string;
  nameEn?: string;
  nameAm?: string;
  description?: string;
  descriptionEn?: string;
  descriptionAm?: string;
  requiredRole?: string;
  formats?: string[];
};

export type ReportRunInput = {
  parameters?: Record<string, string>;
  format?: "json" | "csv";
};

export type ReportRunResult = {
  jobId: string;
  status?: string;
  reportCode?: string;
  pollUrl?: string;
};

export const ANALYTICS_METRIC_CODES = [
  "verification.count",
  "verification.invalid_rate",
  "stamp.activated.count",
  "compliance.open_alerts",
  "compliance.open_cases",
  "org.active.count",
] as const;

export type AnalyticsMetricCode = (typeof ANALYTICS_METRIC_CODES)[number];

export type MetricSnapshotPoint = {
  date: string;
  value: number;
};

export type AnalyticsTrend = {
  metricCode: string;
  points: MetricSnapshotPoint[];
};

export type AdminUidPolicySummary = {
  id: string;
  code?: string;
  version?: number;
  nameEn?: string;
  nameAm?: string;
  status?: string;
};

export type AdminFailedBatch = {
  id: string;
  requestId?: string;
  reason?: string;
  quantity?: number;
};

export type AdminDashboardPayload = {
  generatedAt?: string;
  asOf?: string;
  timestamp?: string;
  users?: Record<string, unknown>;
  organizations?: Record<string, unknown>;
  uidPolicies?: Record<string, unknown>;
  stampInventory?: Record<string, unknown>;
  uidBatches?: Record<string, unknown>;
  failedBatches?: AdminFailedBatch[];
  recentUidPolicies?: AdminUidPolicySummary[];
  auditEvents?: Record<string, unknown>;
  activeSessions?: number;
  [key: string]: unknown;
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

export type Notification = {
  id: string;
  userId: string;
  channel?: string;
  status?: string;
  subject?: string;
  body?: string;
  referenceType?: string;
  referenceId?: string;
  organizationId?: string;
  readAt?: string | null;
  createdAt?: string;
  templateCode?: string;
  category?: string;
};

export type NotificationStreamTicket = {
  ticket: string;
  expiresIn: number;
};

export type NotificationStreamPayload = {
  id: string;
  userId: string;
  subject?: string;
  body?: string;
  referenceType?: string;
  referenceId?: string;
  organizationId?: string;
  createdAt?: string;
};

export const NOTIFICATION_CATEGORIES = [
  "licensing",
  "stamps",
  "compliance",
  "organization",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export type NotificationPreference = {
  channel: string;
  category: string;
  enabled: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
};

export type AdminNotificationMetrics = {
  queuedCount?: number;
  failedCount?: number;
  oldestQueuedAgeSeconds?: number;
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
  "ports",
] as const;

export type AdminReferenceResource = (typeof ADMIN_REFERENCE_RESOURCES)[number];

export const SEARCH_CATEGORIES = [
  "organization",
  "facility",
  "license",
  "product",
  "stamp",
  "batch",
  "stamp_order",
  "compliance_case",
  "compliance_alert",
  "field_officer",
  "user",
] as const;

export type SearchCategory = (typeof SEARCH_CATEGORIES)[number];

export type SearchHit = {
  category: SearchCategory | string;
  resourceId: string;
  titleEn?: string | null;
  titleAm?: string | null;
  subtitle?: string | null;
  matchedField?: string | null;
  highlight?: string | null;
  organizationId?: string | null;
  deepLink?: string | null;
  score?: number;
};

export type AdminDashboard = AdminDashboardPayload;
