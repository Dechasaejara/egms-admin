import {
  allocateShipmentAction,
  createShipmentAction,
  createTraceEntityAction,
  dispatchShipmentAction,
  packEntityAction,
  receiveShipmentAction,
  sealEntityAction,
  unpackEntityAction,
} from "@/features/shipments/actions";
import { TRACE_ENTITY_TYPES } from "@/features/shipments/schemas";
import type { Facility } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextArea, TextField } from "@/components/ui/TextField";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function facilityOptions(locale: Locale, facilities: Facility[]) {
  return facilities.map((facility) => ({
    value: facility.id,
    label: localizedLabel(locale, facility.nameEn, facility.nameAm),
  }));
}

export function CreateTraceEntityForm({
  locale,
  organizationId,
  facilities,
}: {
  locale: Locale;
  organizationId: string;
  facilities: Facility[];
}) {
  return (
    <MutationForm
      action={createTraceEntityAction}
      locale={locale}
      refreshOnSettle
      className="grid gap-4"
    >
      <input type="hidden" name="organizationId" value={organizationId} />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.entityType")}
        name="entityType"
        required
        options={TRACE_ENTITY_TYPES.map((value) => ({ value, label: value }))}
      />
      <TextField
        label={t(locale, "ops.externalId")}
        name="externalIdentifier"
        required
        className="font-mono"
      />
      <DropdownField
        locale={locale}
        label={t(locale, "common.facility")}
        name="facilityId"
        options={facilityOptions(locale, facilities)}
      />
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.createEntity")}
      </SubmitButton>
    </MutationForm>
  );
}

export function PackEntityForms({
  locale,
  organizationId,
  entityId,
}: {
  locale: Locale;
  organizationId: string;
  entityId: string;
}) {
  return (
    <div className="grid gap-4">
      <MutationForm action={packEntityAction} locale={locale} className="grid gap-3">
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="entityId" value={entityId} />
        <TextArea
          label={t(locale, "ops.stampIds")}
          name="stampIds"
          className="min-h-20 font-mono"
        />
        <TextArea
          label={t(locale, "ops.childEntityIds")}
          name="childEntityIds"
          className="min-h-16 font-mono"
        />
        <SubmitButton locale={locale}>{t(locale, "ops.pack")}</SubmitButton>
      </MutationForm>
      <MutationForm action={sealEntityAction} locale={locale}>
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="entityId" value={entityId} />
        <SubmitButton locale={locale} variant="secondary">
          {t(locale, "ops.seal")}
        </SubmitButton>
      </MutationForm>
      <MutationForm action={unpackEntityAction} locale={locale} className="grid gap-3">
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="entityId" value={entityId} />
        <TextArea
          label={t(locale, "ops.stampIds")}
          name="stampIds"
          className="min-h-16 font-mono"
        />
        <SubmitButton locale={locale} variant="ghost">
          {t(locale, "ops.unpack")}
        </SubmitButton>
      </MutationForm>
    </div>
  );
}

export function CreateShipmentForm({
  locale,
  organizationId,
  facilities,
}: {
  locale: Locale;
  organizationId: string;
  facilities: Facility[];
}) {
  const options = facilityOptions(locale, facilities);
  return (
    <MutationForm
      action={createShipmentAction}
      locale={locale}
      refreshOnSettle
      className="grid gap-4"
    >
      <input type="hidden" name="organizationId" value={organizationId} />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.source")}
        name="sourceFacilityId"
        options={options}
      />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.destination")}
        name="destinationFacilityId"
        options={options}
      />
      <TextField label={t(locale, "ops.sourceName")} name="sourceName" autoComplete="off" />
      <TextField
        label={t(locale, "ops.destinationName")}
        name="destinationName"
        autoComplete="off"
      />
      <SubmitButton locale={locale} className="w-full sm:ml-auto sm:w-auto">
        {t(locale, "ops.createShipment")}
      </SubmitButton>
    </MutationForm>
  );
}

export function ShipmentLoadForms({
  locale,
  organizationId,
  shipmentId,
}: {
  locale: Locale;
  organizationId: string;
  shipmentId: string;
}) {
  return (
    <div className="grid gap-4">
      <MutationForm
        action={allocateShipmentAction}
        locale={locale}
        className="grid gap-3"
      >
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="shipmentId" value={shipmentId} />
        <TextArea
          label={t(locale, "ops.entityIds")}
          name="entityIds"
          required
          className="min-h-16 font-mono"
        />
        <SubmitButton locale={locale}>{t(locale, "ops.allocateEntities")}</SubmitButton>
      </MutationForm>
      <MutationForm action={dispatchShipmentAction} locale={locale}>
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="shipmentId" value={shipmentId} />
        <SubmitButton locale={locale} variant="secondary">
          {t(locale, "ops.dispatch")}
        </SubmitButton>
      </MutationForm>
      <MutationForm action={receiveShipmentAction} locale={locale}>
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="shipmentId" value={shipmentId} />
        <SubmitButton locale={locale} variant="secondary">
          {t(locale, "ops.receive")}
        </SubmitButton>
      </MutationForm>
    </div>
  );
}
