"use client";

import { useActionState, useEffect, useState } from "react";
import { loginAction, mfaAction } from "@/lib/actions/auth";
import { useActionToast } from "@/components/ui/useActionToast";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function LoginForm({ locale }: { locale: Locale }) {
  const [loginState, loginFormAction, loginPending] = useActionState(
    loginAction,
    {},
  );
  const [mfaState, mfaFormAction, mfaPending] = useActionState(mfaAction, {});
  const [mfaToken, setMfaToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (loginState.mfaToken) setMfaToken(loginState.mfaToken);
  }, [loginState.mfaToken]);

  const token = loginState.mfaToken || mfaState.mfaToken || mfaToken;
  const mfaRequired = loginState.mfaRequired || mfaState.mfaRequired;

  useActionToast({ locale, pending: loginPending, state: loginState });
  useActionToast({ locale, pending: mfaPending, state: mfaState });

  if (mfaRequired && token) {
    return (
      <form
        action={mfaFormAction}
        className="flex flex-col gap-5 animate-in fade-in duration-300"
      >
        <input type="hidden" name="mfaToken" value={token} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="mfa-code" className="label text-sm font-medium">
            {t(locale, "common.mfaCode")}
          </label>
          <input
            id="mfa-code"
            className="field font-mono text-center tracking-[0.25em] text-lg transition-all focus:ring-2 focus:ring-brand/20"
            name="code"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            autoComplete="one-time-code"
            placeholder="000000"
            required
            autoFocus
          />
        </div>

        <Button
          type="submit"
          layout="full"
          className="py-2.5"
          loading={mfaPending}
          loadingLabel={t(locale, "common.verifying")}
        >
          {t(locale, "common.verifyContinue")}
        </Button>
      </form>
    );
  }

  return (
    <form
      action={loginFormAction}
      className="flex flex-col gap-5 animate-in fade-in duration-300"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="identifier" className="label text-sm font-medium">
          {t(locale, "common.identifier")}
        </label>
        <input
          id="identifier"
          className="field transition-all focus:ring-2 focus:ring-brand/20"
          name="identifier"
          type="text"
          autoComplete="username"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="label text-sm font-medium">
          {t(locale, "common.password")}
        </label>
        <div className="relative flex items-center">
          <input
            id="password"
            className="field w-full pr-10 transition-all focus:ring-2 focus:ring-brand/20"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 text-ink-soft hover:text-ink focus:outline-none transition-colors"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" x2="22" y1="2" y2="22" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        layout="full"
        className="py-2.5"
        loading={loginPending}
        loadingLabel={t(locale, "common.signingIn")}
      >
        {t(locale, "common.signIn")}
      </Button>
    </form>
  );
}