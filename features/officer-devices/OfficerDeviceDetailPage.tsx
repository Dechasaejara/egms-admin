import "server-only";

import Link from "next/link";
import {
  issueOfficerDeviceEnrollmentTokenAction,
  resetOfficerDeviceEnrollmentAction,
} from "@/features/officer-devices/actions";
import {
  getOfficerDeviceForFeature,
  listOfficerDeviceFieldOfficersForFeature,
} from "@/features/officer-devices/api";
import { OfficerDeviceReassignAside } from "@/features/officer-devices/components/OfficerDeviceAside";
import { OfficerDeviceTrustRail } from "@/features/officer-devices/components/OfficerDeviceAside";
import { OfficerEnrollmentCallout } from "@/features/officer-devices/components/OfficerDeviceAside";
import { OfficerEnrollmentPayloadPanel } from "@/features/officer-devices/components/OfficerEnrollmentPayloadPanel";
import { OfficerIssueEnrollmentSection } from "@/features/officer-devices/components/OfficerEnrollmentSections";
import { OfficerResetEnrollmentSection } from "@/features/officer-devices/components/OfficerEnrollmentSections";
import { NavIcon } from "@/components/layout/NavIcon";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canIssueOfficerEnrollmentToken,
  canReadFieldOfficers,
  canReadOfficerDevices,
  canReassignOfficerDevice,
  displayName,
} from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { resolveOfficerDeviceEnrollmentContext } from "@/features/officer-devices/officer-device-enrollment-context";
import { query, queryRecord, type FeatureResult } from "@/lib/query";
import type { AuthUser } from "@/lib/api/types";
import type { OfficerDeviceDetail } from "@/features/officer-devices/api";

function shortId(value?: string | null) {
  if (!value) return "—";
  return value.length > 12 ? `${value.slice(0, 8)}…` : value;
}

type OfficerDeviceDetailModel = {
  row: OfficerDeviceDetail;
  officers: Awaited<ReturnType<typeof query<AuthUser[]>>> | null;
};

async function loadOfficerDeviceDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<OfficerDeviceDetailModel>> {
  if (!canReadOfficerDevices(actor)) return { kind: "forbidden" };

  const loadReassignOfficers =
    canReassignOfficerDevice(actor) && canReadFieldOfficers(actor);
  const [device, officers] = await Promise.all([
    queryRecord((token) => getOfficerDeviceForFeature(token, id)),
    loadReassignOfficers
      ? query((token) =>
          listOfficerDeviceFieldOfficersForFeature(token, { status: "ACTIVE" }),
        )
      : Promise.resolve(null),
  ]);

  if (!device.ok) return { kind: "error", error: device.error };

  return {
    kind: "ok",
    data: { row: device.data, officers },
  };
}

export async function OfficerDeviceDetailPage({
  locale,
  actor,
  deviceId,
}: {
  locale: Locale;
  actor: AuthUser;
  deviceId: string;
}) {
  const model = await loadOfficerDeviceDetailModel(actor, deviceId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data.row;
  const officers = model.data.officers;
  const enrollment = resolveOfficerDeviceEnrollmentContext(row, deviceId);
  const {
    deviceId: resolvedDeviceId,
    assignmentId,
    officerId,
    trustStatus: trust,
    hasEnrollmentIds,
  } = enrollment;
  const officerLabel = row.officer
    ? displayName({
        ...row.officer,
        email: "",
        userType: "FIELD_OFFICER",
      })
    : officerId
      ? officerId
      : "—";
  const canIssue =
    canIssueOfficerEnrollmentToken(actor) &&
    trust === "UNKNOWN" &&
    hasEnrollmentIds;
  const canReset =
    canReassignOfficerDevice(actor) && trust === "TRUSTED" && hasEnrollmentIds;
  const canReassign = canReassignOfficerDevice(actor);
  const title = row.displayName ?? row.deviceCode ?? deviceId.slice(0, 8);
  const entityCode = row.deviceCode ?? deviceId.slice(0, 8);
  const trusted = trust === "TRUSTED";

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/officer-devices"
        parentLabel={t(locale, "nav.officerReaders")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="line"
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "officerDevices.detailBody")}
        verified={trusted}
        verifiedLabel={t(locale, "common.verified")}
        status={row.trustStatus}
        meta={[
          {
            id: "device",
            label: t(locale, "officerDevices.deviceId"),
            value: resolvedDeviceId,
            icon: "line",
            mono: true,
          },
          {
            id: "code",
            label: t(locale, "officerDevices.registrationCode"),
            value: row.deviceCode ?? undefined,
            icon: "record",
            mono: true,
          },
          {
            id: "officer",
            label: t(locale, "officerDevices.fieldOfficer"),
            value: officerId ? (
              <Link href={`/users/${officerId}`} className="ui-link">
                {officerLabel}
              </Link>
            ) : undefined,
            icon: "users",
          },
          {
            id: "assignment",
            label: t(locale, "officerDevices.assignmentId"),
            value: assignmentId ? shortId(assignmentId) : undefined,
            icon: "audit",
            mono: true,
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "trust",
            label: t(locale, "officerDevices.trustStatus"),
            value: row.trustStatus ?? "—",
            tone: trusted ? "gold" : "blue",
            icon: "shield",
            tabId: "officer-device-overview",
          },
          {
            id: "officer",
            label: t(locale, "officerDevices.fieldOfficer"),
            value: officerId ? officerLabel : "—",
            tone: "teal",
            icon: "users",
          },
          {
            id: "serial",
            label: t(locale, "officerDevices.manufacturerSerial"),
            value: row.manufacturerSerial?.trim() ? row.manufacturerSerial : "—",
            tone: "primary",
            icon: "uid",
          },
          {
            id: "cert",
            label: t(locale, "officerDevices.validUntil"),
            value: row.certificate?.validUntil
              ? formatDate(row.certificate.validUntil, locale)
              : "—",
            tone: "blue",
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="officer-device-overview"
              title={t(locale, "detail.profile")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "officerDevices.profileDesc")}
                    icon="line"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="line"
                        label={t(locale, "officerDevices.deviceId")}
                        value={resolvedDeviceId}
                        mono
                      />
                      <DetailField
                        icon="record"
                        label={t(locale, "officerDevices.registrationCode")}
                        value={row.deviceCode ?? "—"}
                        mono
                      />
                      <DetailField
                        icon="ref"
                        label={t(locale, "officerDevices.displayName")}
                        value={row.displayName}
                      />
                      <DetailField
                        icon="uid"
                        label={t(locale, "officerDevices.manufacturerSerial")}
                        value={row.manufacturerSerial ?? "—"}
                        mono
                      />
                      <DetailField
                        icon="users"
                        label={t(locale, "officerDevices.fieldOfficer")}
                        value={
                          officerId ? (
                            <Link href={`/users/${officerId}`} className="ui-link">
                              {officerLabel}
                            </Link>
                          ) : (
                            "—"
                          )
                        }
                      />
                      <DetailField
                        icon="audit"
                        label={t(locale, "officerDevices.assignmentId")}
                        value={assignmentId ?? "—"}
                        mono
                      />
                      <DetailField
                        icon="shield"
                        label={t(locale, "officerDevices.trustStatus")}
                        value={<StatusBadge status={row.trustStatus} locale={locale} />}
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "officerDevices.lifecycleTitle")}
                    description={t(locale, "officerDevices.enrollMobileOnly")}
                    status={row.trustStatus}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{row.trustStatus ?? "—"}</strong>
                      </>
                    }
                  >
                    <OfficerDeviceTrustRail locale={locale} trustStatus={trust} />
                    {canReassign && officers ? (
                      <OfficerDeviceReassignAside
                        locale={locale}
                        deviceId={resolvedDeviceId}
                        officers={officers}
                        officerId={officerId}
                        trustStatus={trust}
                      />
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailPanel
              title={t(locale, "officerDevices.enrollmentPayloadTitle")}
              description={t(locale, "officerDevices.enrollmentPanelDesc")}
              tabIcon="line"
              icon={<NavIcon name="line" />}
            >
              <OfficerEnrollmentCallout
                locale={locale}
                trust={trust}
                hasEnrollmentIds={hasEnrollmentIds}
              />
              {canIssue ? (
                <OfficerIssueEnrollmentSection
                  locale={locale}
                  deviceId={resolvedDeviceId}
                  assignmentId={assignmentId}
                  officerId={officerId}
                  issueAction={issueOfficerDeviceEnrollmentTokenAction.bind(
                    null,
                    resolvedDeviceId,
                  )}
                />
              ) : canReset ? (
                <OfficerResetEnrollmentSection
                  locale={locale}
                  deviceId={resolvedDeviceId}
                  assignmentId={assignmentId}
                  officerId={officerId}
                  resetAction={resetOfficerDeviceEnrollmentAction.bind(
                    null,
                    resolvedDeviceId,
                  )}
                />
              ) : (
                <OfficerEnrollmentPayloadPanel
                  locale={locale}
                  deviceId={resolvedDeviceId}
                  assignmentId={assignmentId}
                  officerId={officerId}
                />
              )}
            </DetailPanel>

            {row.certificate?.publicKeyPem ? (
              <DetailPanel
                title={t(locale, "officerDevices.certificate")}
                description={t(locale, "officerDevices.certificateDesc")}
                tabIcon="shield"
                icon={<NavIcon name="shield" />}
              >
                <DetailFieldGrid>
                  <DetailField
                    label={t(locale, "officerDevices.certificateId")}
                    value={row.certificate.id}
                    mono
                  />
                  <DetailField
                    label={t(locale, "officerDevices.fingerprint")}
                    value={row.certificate.fingerprintSha256}
                    mono
                  />
                  <DetailField
                    label={t(locale, "officerDevices.validUntil")}
                    value={
                      row.certificate.validUntil
                        ? formatDate(row.certificate.validUntil, locale)
                        : "—"
                    }
                  />
                </DetailFieldGrid>
                <pre className="officer-device-pem">{row.certificate.publicKeyPem}</pre>
              </DetailPanel>
            ) : null}
          </>
        }
      />
    </>
  );
}