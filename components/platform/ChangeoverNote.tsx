import { formatDateTime } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { ChangeoverTag } from "@/lib/api/types";

export function ChangeoverNote({
  locale,
  tag,
}: {
  locale: Locale;
  tag?: ChangeoverTag | null;
}) {
  const alignment = (tag?.alignment ?? "NONE").toUpperCase();
  const window = tag?.window;
  const label =
    alignment === "WITHIN"
      ? t(locale, "platform.changeoverWithin")
      : alignment === "OUTSIDE"
        ? t(locale, "platform.changeoverOutside")
        : t(locale, "platform.changeoverNone");

  return (
    <div className="changeover-note">
      <p className="changeover-note-title">{label}</p>
      {alignment !== "NONE" && window?.startsAt ? (
        <p className="changeover-note-meta">
          {formatDateTime(window.startsAt, locale)}
          {window.endsAt ? ` – ${formatDateTime(window.endsAt, locale)}` : ""}
          {window.durationMinutes
            ? ` · ${window.durationMinutes} ${t(locale, "platform.minutes")}`
            : ""}
          {window.scope ? ` · ${window.scope}` : ""}
        </p>
      ) : null}
    </div>
  );
}
