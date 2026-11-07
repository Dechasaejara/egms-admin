import { t, type Locale } from "@/lib/i18n";

export function OfficerEnrollmentCallout({
  locale,
  trust,
  hasEnrollmentIds,
}: {
  locale: Locale;
  trust: string;
  hasEnrollmentIds: boolean;
}) {
  const messages: string[] = [];
  if (trust === "TRUSTED") messages.push(t(locale, "officerDevices.enrollmentAlreadyTrusted"));
  if (trust === "REVOKED") messages.push(t(locale, "officerDevices.enrollmentRevoked"));
  if (!hasEnrollmentIds) messages.push(t(locale, "officerDevices.enrollmentMissingIds"));

  if (!messages.length) return null;

  return (
    <div className="officer-enrollment-callout" role="status">
      {messages.map((message) => (
        <p key={message} className="officer-enrollment-callout__text">
          {message}
        </p>
      ))}
    </div>
  );
}
