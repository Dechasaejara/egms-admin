import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import { dotcodeIssuanceMode } from "@/lib/dotcode-issuance";
import type { DotcodeStatus } from "@/lib/api/types";

export function DotcodeIssuanceNotice({
  locale,
  status,
}: {
  locale: Locale;
  status: DotcodeStatus;
}) {
  const mode = dotcodeIssuanceMode(status) || "off";
  const nodeEnv = status.nodeEnv ?? "—";

  return (
    <div className="ui-alert page-form-grid-span-2" role="alert">
      <p>{t(locale, "ops.issuanceDisabledHint", { mode, nodeEnv })}</p>
      <p className="mt-2">
        <Link href="/issuance" className="ui-link">
          {t(locale, "ops.issuanceStatusLink")}
        </Link>
      </p>
    </div>
  );
}
