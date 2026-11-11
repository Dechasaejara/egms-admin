import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser, listUserSessions } from "@/lib/api/users";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { displayName } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function UserSessionPage({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const [{ id, sessionId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
      const user = await queryRecord((token) => getUser(token, id));
  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }

  const sessions = await query((token) => listUserSessions(token, id));
  if (!sessions.ok) {
    return <PageFailure locale={locale} error={sessions.error} />;
  }

  const session = sessions.data.find((item) => item.id === sessionId);
  if (!session) {
    notFound();
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={session.deviceName ?? t(locale, "users.session")}
        description={user.data.email}
        breadcrumbLabels={{
          [id]: displayName(user.data),
        }}
        meta={<span className="font-mono">{session.id.slice(0, 8)}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField
                label={t(locale, "users.session")}
                value={session.deviceName ?? session.id}
              />
              <DetailField label={t(locale, "common.address")} value={session.ipAddress} mono />
              <DetailField
                label={t(locale, "common.user")}
                value={
                  <Link href={`/users/${id}`} className="ui-link">
                    {displayName(user.data)}
                  </Link>
                }
              />
              <DetailField
                label={t(locale, "common.created")}
                value={formatDate(session.createdAt, locale)}
              />
              <DetailField
                label={t(locale, "common.updated")}
                value={formatDate(session.lastSeenAt, locale)}
              />
              <DetailField
                label={t(locale, "common.expires")}
                value={formatDate(session.expiresAt, locale)}
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
