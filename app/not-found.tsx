import { NotFoundState } from "@/components/ui/QueryState";
import { getLocale } from "@/lib/i18n/server";

export default async function RootNotFound() {
  const locale = await getLocale();
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg">
        <NotFoundState locale={locale} />
      </div>
    </div>
  );
}
