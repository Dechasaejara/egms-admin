import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser, listUserSessions } from "@/features/users/api";
import { displayName } from "@/lib/auth/permissions";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageFailure } from "@/components/ui/QueryState";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";

export async function UserSessionPage({
  locale,
  id,
  sessionId,
}: {
  locale: Locale;
  id: string;
  sessionId: string;
}) {
  const [user, sessions] = await Promise.all([
    queryRecord((token) => getUser(token, id)),
    query((token) => listUserSessions(token, id)),
  ]);

  if (!user.ok) {
    return <PageFailure locale={locale} error={user.error} />;
  }
  if (!sessions.ok) {
    return <PageFailure locale={locale} error={sessions.error} />;
  }

  const session = sessions.data.find((item) => item.id === sessionId);
  if (!session) {
    notFound();
  }

  const userName = displayName(user.data);
  const sessionTitle = session.deviceName ?? t(locale, "users.session");
  const entityCode = session.id.slice(0, 8);

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/users/${id}`}
        parentLabel={userName}
        currentLabel={sessionTitle}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="refresh"
        ariaLabel={t(locale, "common.entitySummary")}
        title={sessionTitle}
        subtitle={
          <Link href={`/users/${id}`} className="ui-link">
            {userName}
          </Link>
        }
        meta={[
          {
            id: "session",
            label: t(locale, "users.session"),
            value: session.deviceName ?? session.id,
            icon: "refresh",
          },
          {
            id: "address",
            label: t(locale, "common.address"),
            value: session.ipAddress,
            icon: "pin",
            mono: true,
          },
          {
            id: "user",
            label: t(locale, "common.user"),
            value: (
              <Link href={`/users/${id}`} className="ui-link">
                {userName}
              </Link>
            ),
            icon: "users",
          },
          {
            id: "created",
            label: t(locale, "common.created"),
            value: formatDate(session.createdAt, locale),
            icon: "calendar",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="user-session-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "users.session")}
                  description={t(locale, "users.devicesBody")}
                  icon="refresh"
                >
                  <DetailFieldGrid>
                    <DetailField
                      label={t(locale, "users.session")}
                      value={session.deviceName ?? session.id}
                    />
                    <DetailField
                      icon="pin"
                      label={t(locale, "common.address")}
                      value={session.ipAddress}
                      mono
                    />
                    <DetailField
                      icon="users"
                      label={t(locale, "common.user")}
                      value={
                        <Link href={`/users/${id}`} className="ui-link">
                          {userName}
                        </Link>
                      }
                    />
                    <DetailField
                      icon="calendar"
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
                </DetailOverviewCard>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}