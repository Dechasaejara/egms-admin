import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { UserDetailView } from "@/features/users/components/UserDetailView";
import { loadUserDetailModel } from "@/features/users/load-user-detail";
import type { AuthUser } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

export async function UserDetailPage({
  locale,
  actor,
  userId,
}: {
  locale: Locale;
  actor: AuthUser;
  userId: string;
}) {
  const model = await loadUserDetailModel(userId, actor);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }
  return (
    <UserDetailView
      locale={locale}
      actor={actor}
      userId={userId}
      model={model.data}
    />
  );
}
