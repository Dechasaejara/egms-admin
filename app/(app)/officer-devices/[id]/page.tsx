import Link from "next/link";
import {
  issueOfficerDeviceEnrollmentTokenAction,
  resetOfficerDeviceEnrollmentAction,
} from "@/lib/actions/officer-devices";
import { getOfficerDevice } from "@/lib/api/officer-devices";
import { listAllFieldOfficers } from "@/lib/api/field-officers";
import { NavIcon } from "@/components/layout/NavIcon";
import { OfficerDeviceReassignAside } from "@/components/officer-devices/OfficerDeviceReassignAside";
import { OfficerDeviceTrustRail } from "@/components/officer-devices/OfficerDeviceTrustRail";
import { OfficerEnrollmentCallout } from "@/components/officer-devices/OfficerEnrollmentCallout";
import { OfficerEnrollmentPayloadPanel } from "@/components/officer-devices/OfficerEnrollmentPayloadPanel";
import { OfficerIssueEnrollmentSection } from "@/components/officer-devices/OfficerIssueEnrollmentSection";
import { OfficerResetEnrollmentSection } from "@/components/officer-devices/OfficerResetEnrollmentSection";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailMeta,
  DetailPanel,
  DetailSummary,
} from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { HeaderFact, PageHeader } from "@/components/ui/PageHeader";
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
import { t } from "@/lib/i18n";
import { resolveOfficerDeviceEnrollmentContext } from "@/lib/officer-device-enrollment-context";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

function shortId(value?: string | null) {
  if (!value) return "—";
  return value.length > 12 ? `${value.slice(0, 8)}…` : value;
}

export default async function OfficerDeviceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadOfficerDevices(user)) return <ForbiddenState locale={locale} />;

  const loadReassignOfficers =
    canReassignOfficerDevice(user) && canReadFieldOfficers(user);
  const [device, officers] = await Promise.all([
    queryRecord((token) => getOfficerDevice(token, id)),
    loadReassignOfficers
      ? query((token) => listAllFieldOfficers(token, { status: "ACTIVE" }))
      : Promise.resolve(null),
  ]);

  if (!device.ok) return <PageFailure locale={locale} error={device.error} />;

  const row = device.data;
  const enrollment = resolveOfficerDeviceEnrollmentContext(row, id);
  const { deviceId, assignmentId, officerId, trustStatus: trust, hasEnrollmentIds } =
    enrollment;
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
    canIssueOfficerEnrollmentToken(user) && trust === "UNKNOWN" && hasEnrollmentIds;
  const canReset =
    canReassignOfficerDevice(user) && trust === "TRUSTED" && hasEnrollmentIds;
  const canReassign = canReassignOfficerDevice(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={row.displayName ?? row.deviceCode ?? id.slice(0, 8)}
        description={t(locale, "officerDevices.detailBody")}
        status={row.trustStatus}
        icon="line"
        breadcrumbLabels={{ [id]: row.deviceCode ?? id.slice(0, 8) }}
        action={{ href: "/officer-devices", label: t(locale, "officerDevices.backToList") }}
        meta={
          <>
            <HeaderFact label={t(locale, "officerDevices.deviceId")}>
              <span className="font-mono">{deviceId}</span>
            </HeaderFact>
            <HeaderFact label={t(locale, "officerDevices.registrationCode")}>
              <span className="font-mono">{row.deviceCode ?? "—"}</span>
            </HeaderFact>
            {officerId ? (
              <HeaderFact label={t(locale, "officerDevices.fieldOfficer")}>
                <Link href={`/users/${officerId}`} className="ui-link">
                  {officerLabel}
                </Link>
              </HeaderFact>
            ) : null}
            <HeaderFact label={t(locale, "officerDevices.trustStatus")}>
              <StatusBadge status={row.trustStatus} locale={locale} />
            </HeaderFact>
          </>
        }
      />
      <DetailLayout
        main={
          <>
            <DetailPanel
              title={t(locale, "detail.profile")}
              description={`${t(locale, "officerDevices.profileDesc")} ${t(locale, "officerDevices.deviceIdHint")}`}
              tabIcon="overview"
              icon={<NavIcon name="overview" />}
            >
              <DetailSummary>
                <DetailMeta
                  label={t(locale, "officerDevices.trustStatus")}
                  value={<StatusBadge status={row.trustStatus} locale={locale} />}
                />
                <DetailMeta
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
                <DetailMeta
                  label={t(locale, "officerDevices.deviceId")}
                  value={<span className="font-mono break-all">{deviceId}</span>}
                />
                <DetailMeta
                  label={t(locale, "officerDevices.registrationCode")}
                  value={<span className="font-mono">{row.deviceCode ?? "—"}</span>}
                />
                <DetailMeta
                  label={t(locale, "officerDevices.assignmentId")}
                  value={<span className="font-mono">{shortId(assignmentId)}</span>}
                />
              </DetailSummary>
              <DetailFieldGrid>
                <DetailField
                  icon="line"
                  label={t(locale, "officerDevices.deviceId")}
                  value={deviceId}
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
              </DetailFieldGrid>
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
                  deviceId={deviceId}
                  assignmentId={assignmentId}
                  officerId={officerId}
                  issueAction={issueOfficerDeviceEnrollmentTokenAction.bind(null, deviceId)}
                />
              ) : canReset ? (
                <OfficerResetEnrollmentSection
                  locale={locale}
                  deviceId={deviceId}
                  assignmentId={assignmentId}
                  officerId={officerId}
                  resetAction={resetOfficerDeviceEnrollmentAction.bind(null, deviceId)}
                />
              ) : (
                <OfficerEnrollmentPayloadPanel
                  locale={locale}
                  deviceId={deviceId}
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
        aside={
          <>
            <LifecycleAside
              locale={locale}
              title={t(locale, "officerDevices.lifecycleTitle")}
              description={t(locale, "officerDevices.enrollMobileOnly")}
              icon={<NavIcon name="line" />}
            >
              <OfficerDeviceTrustRail locale={locale} trustStatus={trust} />
            </LifecycleAside>
            {canReassign && officers ? (
              <OfficerDeviceReassignAside
                locale={locale}
                deviceId={deviceId}
                officers={officers}
                officerId={officerId}
                trustStatus={trust}
              />
            ) : null}
          </>
        }
      />
    </>
  );
}
