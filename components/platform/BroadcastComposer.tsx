import { createBroadcastAction } from "@/lib/actions/platform";
import { BroadcastForm } from "@/components/platform/BroadcastForm";
import type { BroadcastOptions, Organization } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function BroadcastComposer({
  locale,
  options,
  organizations,
}: {
  locale: Locale;
  options: BroadcastOptions;
  organizations: Organization[];
}) {
  return (
    <section className="card ui-surface-pad">
      <h2 className="ui-section-title">{t(locale, "platform.saveBroadcast")}</h2>
      <p className="ui-section-desc mt-1">{t(locale, "platform.broadcastsBody")}</p>
      <div className="mt-4">
        <BroadcastForm
          locale={locale}
          options={options}
          organizations={organizations}
          action={createBroadcastAction}
          submitLabel={t(locale, "platform.saveBroadcast")}
          allowPublish
        />
      </div>
    </section>
  );
}
