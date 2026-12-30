import {
  clientValidation,
  formFieldValue,
  parseJsonFormField,
  requireFormFields,
  requirePositiveFormNumber,
  type ClientValidationResult,
} from "@/lib/validation/client";
import {
  validateUidPolicyRuleMessages,
} from "@/lib/validation/uid-policy";
import { sanitizeUidComponentsForCreate } from "@/lib/validation/uid-components";
import { t, type Locale } from "@/lib/i18n";
import { systemConfigValueKind } from "@/features/system-config/system-config";
import { isValidEgmsUsername } from "@/lib/validation/username";

function mergeResults(
  ...results: Array<ClientValidationResult | { ok: true }>
): ClientValidationResult {
  const messages = results.flatMap((result) =>
    "messages" in result ? result.messages : [],
  );
  return clientValidation(messages);
}

function fieldRequired(locale: Locale, label: string) {
  return t(locale, "validation.fieldRequired", { field: label });
}

export function validateUidPolicyForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  const required = requireFormFields(form, [
    { name: "code", message: fieldRequired(locale, t(locale, "common.code")) },
    { name: "nameEn", message: fieldRequired(locale, t(locale, "common.nameEn")) },
    { name: "nameAm", message: fieldRequired(locale, t(locale, "common.nameAm")) },
    { name: "template", message: fieldRequired(locale, t(locale, "common.template")) },
  ]);
  const parsed = parseJsonFormField(
    form,
    "componentsJson",
    t(locale, "validation.invalidJson"),
  );
  if (!parsed.ok && "messages" in parsed) {
    return mergeResults(required, parsed);
  }
  const components = sanitizeUidComponentsForCreate(
    (parsed as { ok: true; value: unknown }).value,
  );
  const ruleMessages = validateUidPolicyRuleMessages(
    {
      template: formFieldValue(form, "template"),
      components,
      validationRegex: formFieldValue(form, "validationRegex") || undefined,
      minLength: formFieldValue(form, "minLength")
        ? Number(formFieldValue(form, "minLength"))
        : undefined,
      maxLength: formFieldValue(form, "maxLength")
        ? Number(formFieldValue(form, "maxLength"))
        : undefined,
    },
    locale,
  );
  return mergeResults(required, clientValidation(ruleMessages));
}

export function validateOrganizationForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    {
      name: "organizationType",
      message: fieldRequired(locale, t(locale, "common.organizationType")),
    },
    {
      name: "legalNameEn",
      message: fieldRequired(locale, t(locale, "common.nameEn")),
    },
    {
      name: "legalNameAm",
      message: fieldRequired(locale, t(locale, "common.nameAm")),
    },
    { name: "tin", message: fieldRequired(locale, t(locale, "common.tin")) },
  ]);
}

export function validateFacilityForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    {
      name: "organizationId",
      message: t(locale, "common.selectOrganization"),
    },
    {
      name: "nameEn",
      message: fieldRequired(locale, t(locale, "common.nameEn")),
    },
    {
      name: "nameAm",
      message: fieldRequired(locale, t(locale, "common.nameAm")),
    },
    { name: "type", message: fieldRequired(locale, t(locale, "common.type")) },
    { name: "regionId", message: t(locale, "common.selectRegion") },
    { name: "zoneId", message: t(locale, "common.selectZone") },
    { name: "woredaId", message: t(locale, "common.selectWoreda") },
    { name: "kebeleId", message: t(locale, "common.selectKebele") },
  ]);
}

export function validateProductForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  const required = requireFormFields(form, [
    {
      name: "organizationId",
      message: t(locale, "common.selectOrganization"),
    },
    {
      name: "goodsCategoryId",
      message: t(locale, "common.selectCategory"),
    },
    {
      name: "nameEn",
      message: fieldRequired(locale, t(locale, "common.nameEn")),
    },
    {
      name: "nameAm",
      message: fieldRequired(locale, t(locale, "common.nameAm")),
    },
    {
      name: "primaryUnitId",
      message: t(locale, "common.selectUnit"),
    },
  ]);
  const manufacturer = formFieldValue(form, "organizationType") === "MANUFACTURER";
  const lineIds = new FormData(form).getAll("productionLineIds").map(String).filter(Boolean);
  const lines =
    manufacturer && lineIds.length === 0
      ? clientValidation([t(locale, "catalog.productionLinesRequired")])
      : { ok: true as const };
  return mergeResults(required, lines);
}

export function validateInspectionTemplateForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    { name: "code", message: fieldRequired(locale, t(locale, "common.code")) },
    { name: "nameEn", message: fieldRequired(locale, t(locale, "common.nameEn")) },
    { name: "nameAm", message: fieldRequired(locale, t(locale, "common.nameAm")) },
    {
      name: "inspectionType",
      message: fieldRequired(locale, t(locale, "common.type")),
    },
  ]);
}

export function validateUserForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  const required = requireFormFields(form, [
    {
      name: "username",
      message: fieldRequired(locale, t(locale, "common.username")),
    },
    {
      name: "email",
      message: fieldRequired(locale, t(locale, "common.email")),
    },
    {
      name: "firstName",
      message: fieldRequired(locale, t(locale, "common.firstName")),
    },
    {
      name: "lastName",
      message: fieldRequired(locale, t(locale, "common.lastName")),
    },
    {
      name: "userType",
      message: fieldRequired(locale, t(locale, "common.userType")),
    },
  ]);
  const username = formFieldValue(form, "username");
  if (username && !isValidEgmsUsername(username)) {
    return mergeResults(
      required,
      clientValidation([t(locale, "validation.invalidUsername")]),
    );
  }
  const email = formFieldValue(form, "email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return mergeResults(required, clientValidation([t(locale, "validation.invalidEmail")]));
  }
  return required;
}

export function validateStampOrderForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  const fields: { name: string; message: string }[] = [
    {
      name: "organizationId",
      message: t(locale, "common.selectOrganization"),
    },
    {
      name: "productId",
      message: t(locale, "common.selectProduct"),
    },
    {
      name: "markingTypeId",
      message: t(locale, "common.selectType"),
    },
  ];
  if (form.querySelector('[name="facilityId"]')) {
    fields.push({
      name: "facilityId",
      message: t(locale, "common.selectFacility"),
    });
    fields.push({
      name: "productionLineId",
      message: t(locale, "stamps.productionLineRequired"),
    });
  }
  if (form.querySelector('[name="portId"]')) {
    fields.push({
      name: "portId",
      message: t(locale, "common.selectPort"),
    });
  }
  if (form.querySelector('[name="productVariantId"]')) {
    fields.push({
      name: "productVariantId",
      message: t(locale, "stamps.variantRequired"),
    });
  }
  const required = requireFormFields(form, fields);
  const quantity = requirePositiveFormNumber(
    form,
    "requestedQty",
    t(locale, "common.quantity"),
  );
  const lineProductIds = formFieldValue(form, "lineProductIds")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const productId = formFieldValue(form, "productId");
  const lineMismatch =
    form.querySelector('[name="productionLineId"]') &&
    productId &&
    (lineProductIds.length === 0 || !lineProductIds.includes(productId))
      ? clientValidation([t(locale, "stamps.productNotOnLine")])
      : { ok: true as const };
  return mergeResults(required, quantity, lineMismatch);
}

export function validateLicenseApplicationForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    {
      name: "organizationId",
      message: t(locale, "common.selectOrganization"),
    },
    {
      name: "licenseType",
      message: fieldRequired(locale, t(locale, "licenses.licenseType")),
    },
  ]);
}

export function validateRoleForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    { name: "code", message: fieldRequired(locale, t(locale, "common.code")) },
    { name: "name", message: fieldRequired(locale, t(locale, "common.name")) },
  ]);
}

export function validatePermissionForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return requireFormFields(form, [
    { name: "code", message: fieldRequired(locale, t(locale, "common.code")) },
    { name: "name", message: fieldRequired(locale, t(locale, "common.name")) },
    {
      name: "resource",
      message: fieldRequired(locale, t(locale, "admin.resource")),
    },
    {
      name: "action",
      message: fieldRequired(locale, t(locale, "admin.actionName")),
    },
  ]);
}

export function validateReferenceForm(
  form: HTMLFormElement,
  locale: Locale,
  resource?: string,
): ClientValidationResult {
  const fields = [
    { name: "code", message: fieldRequired(locale, t(locale, "common.code")) },
  ];
  if (resource === "languages") {
    fields.push({
      name: "name",
      message: fieldRequired(locale, t(locale, "common.name")),
    });
  } else {
    fields.push(
      {
        name: "nameEn",
        message: fieldRequired(locale, t(locale, "common.nameEn")),
      },
      {
        name: "nameAm",
        message: fieldRequired(locale, t(locale, "common.nameAm")),
      },
    );
  }
  if (resource === "zones") {
    fields.push({
      name: "regionId",
      message: t(locale, "common.selectRegion"),
    });
  }
  if (resource === "woredas") {
    fields.push({ name: "zoneId", message: t(locale, "common.selectZone") });
  }
  if (resource === "kebeles") {
    fields.push({
      name: "woredaId",
      message: t(locale, "common.selectWoreda"),
    });
  }
  return requireFormFields(form, fields);
}

export function validateSystemConfigForm(
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  const required = requireFormFields(form, [
    { name: "key", message: fieldRequired(locale, t(locale, "admin.configKey")) },
  ]);
  if (form.querySelector('input[name="skipValue"]')) {
    return required;
  }

  const key = formFieldValue(form, "key");
  const kind = systemConfigValueKind(key);
  if (kind === "retentionDays") {
    return mergeResults(
      required,
      requirePositiveFormNumber(form, "valueDays", t(locale, "admin.retentionDaysLabel")),
    );
  }

  if (kind === "businessStampOrder") {
    const checks = [
      requirePositiveFormNumber(form, "paymentTimeoutHours", t(locale, "admin.paymentTimeoutHours")),
      requireFormFields(form, [
        { name: "currency", message: fieldRequired(locale, t(locale, "admin.currency")) },
      ]),
    ];
    if (formFieldValue(form, "maxIssueQuantityMode") === "number") {
      checks.push(
        requirePositiveFormNumber(
          form,
          "maxIssueQuantity",
          t(locale, "admin.maxIssueQuantity"),
        ),
      );
    }
    return mergeResults(required, ...checks);
  }

  if (kind === "businessLicensing") {
    return mergeResults(
      required,
      requirePositiveFormNumber(form, "defaultTermYears", t(locale, "admin.defaultTermYears")),
      requirePositiveFormNumber(form, "expiryWarningDays", t(locale, "admin.expiryWarningDays")),
    );
  }

  if (kind === "businessCompliance") {
    return required;
  }

  if (kind === "scalar") {
    const valueType = formFieldValue(form, "valueType") || "string";
    if (valueType === "number") {
      const raw = formFieldValue(form, "valueNumber");
      if (!raw || !Number.isFinite(Number(raw))) {
        return mergeResults(required, clientValidation([t(locale, "validation.invalidNumber")]));
      }
    }
    if (valueType === "string" && !formFieldValue(form, "valueText")) {
      return mergeResults(
        required,
        clientValidation([fieldRequired(locale, t(locale, "admin.configValue"))]),
      );
    }
  }

  return required;
}

export const clientFormValidators = {
  uidPolicy: validateUidPolicyForm,
  organization: validateOrganizationForm,
  facility: validateFacilityForm,
  product: validateProductForm,
  inspectionTemplate: validateInspectionTemplateForm,
  user: validateUserForm,
  stampOrder: validateStampOrderForm,
  licenseApplication: validateLicenseApplicationForm,
  role: validateRoleForm,
  permission: validatePermissionForm,
  systemConfig: validateSystemConfigForm,
} as const;

export type ClientFormValidatorKey = keyof typeof clientFormValidators;

export function runClientFormValidation(
  key: ClientFormValidatorKey,
  form: HTMLFormElement,
  locale: Locale,
): ClientValidationResult {
  return clientFormValidators[key](form, locale);
}
