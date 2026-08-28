import { LoginForm } from "@/components/forms/LoginForm";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function LoginPage() {
  const locale = await getLocale();

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 lg:hidden">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            {t(locale, "app.product")}
          </p>
          <p className="text-sm font-semibold text-ink">
            {t(locale, "app.name")}
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {t(locale, "login.title")}
          </h1>
          <p className="mt-1 mb-6 text-sm text-ink-soft">
            {t(locale, "login.body")}
          </p>
          <LoginForm locale={locale} />
        </div>
      </div>
    </div>
  );
}