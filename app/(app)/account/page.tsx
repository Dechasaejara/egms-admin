import { AccountAppearanceSection } from "@/components/account/AccountAppearanceSection";
import { AccountProfileForm } from "@/components/account/AccountProfileForm";
import { getShellLanguages } from "@/lib/app-shell-data";
import {
  DetailField,
  DetailFieldGrid,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ButtonLink } from "@/components/ui/Button";
import { userAccountProvider } from "@/lib/user-account";
import { displayName } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function AccountPage() {
  const [{ locale, session }, languages] = await Promise.all([
    loadPageBootstrap(),
    getShellLanguages(),
  ]);
  const user = session.user;
  const provider = userAccountProvider(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "account.title")}
        description={t(locale, "account.description")}
        actions={
          <ButtonLink href="/account/security" variant="ghost">
            {t(locale, "account.securityNav")}
          </ButtonLink>
        }
      />
      <PageListShell>
        <DetailPanel title={t(locale, "account.identityTitle")}>
          <DetailFieldGrid>
            <DetailField label={t(locale, "common.user")} value={displayName(user)} />
            <DetailField label={t(locale, "common.username")} value={user.username} mono />
            <DetailField label={t(locale, "common.email")} value={user.email} />
          </DetailFieldGrid>
          {provider === "OIDC" ? (
            <p className="mt-4 text-sm text-muted">{t(locale, "account.nameEmailIdpHint")}</p>
          ) : null}
        </DetailPanel>

        <DetailPanel title={t(locale, "account.egmsFieldsTitle")}>
          <p className="mb-4 text-sm text-muted">{t(locale, "account.egmsFieldsLead")}</p>
          <AccountProfileForm locale={locale} user={user} languages={languages} />
        </DetailPanel>

        <AccountAppearanceSection locale={locale} />

        <DetailPanel title={t(locale, "account.notificationsTitle")}>
          <p className="text-sm text-muted">{t(locale, "account.notificationsLead")}</p>
          <ButtonLink href="/notifications/preferences" variant="ghost" className="mt-3">
            {t(locale, "notifications.preferences")}
          </ButtonLink>
        </DetailPanel>
      </PageListShell>
    </>
  );
}