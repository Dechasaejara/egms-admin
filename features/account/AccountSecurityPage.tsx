import { OidcAccountSecurityPanel } from "@/features/account/components/OidcAccountSecurityPanel";
import type { AuthUser } from "@/lib/api/types";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ButtonLink } from "@/components/ui/Button";
import { userAccountProvider } from "@/features/account/user-account";
import { t, type Locale } from "@/lib/i18n";

export function AccountSecurityPage({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const provider = userAccountProvider(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "account.securityTitle")}
        description={t(locale, "account.securityDescription")}
        actions={
          <ButtonLink href="/account" variant="ghost">
            {t(locale, "account.backToAccount")}
          </ButtonLink>
        }
      />
      <PageListShell>
        {provider === "OIDC" ? (
          <DetailPanel title={t(locale, "account.idpSecurityTitle")}>
            <OidcAccountSecurityPanel locale={locale} />
          </DetailPanel>
        ) : (
          <DetailPanel title={t(locale, "account.localPasswordTitle")}>
            <p className="text-sm text-muted">{t(locale, "account.localPasswordLead")}</p>
            <ButtonLink href="/login/change-password" variant="primary" className="mt-4">
              {t(locale, "login.changePasswordTitle")}
            </ButtonLink>
          </DetailPanel>
        )}
      </PageListShell>
    </>
  );
}
