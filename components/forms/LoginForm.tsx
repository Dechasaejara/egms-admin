"use client";

import { useActionState, useEffect, useState } from "react";
import { loginAction, mfaAction } from "@/lib/actions/auth";
import { useActionToast } from "@/components/ui/useActionToast";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

function PasswordToggle({
  locale,
  show,
  onToggle,
}: {
  locale: Locale;
  show: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="login-password-toggle"
      aria-label={show ? t(locale, "common.hidePassword") : t(locale, "common.showPassword")}
    >
      {show ? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-password-icon">
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="2" x2="22" y1="2" y2="22" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden className="login-password-icon">
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}
    </button>
  );
}

export function LoginForm({
  locale,
  nextPath = "/",
}: {
  locale: Locale;
  nextPath?: string;
}) {
  const [loginState, loginFormAction, loginPending] = useActionState(loginAction, {});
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
      <form action={mfaFormAction} className="login-form">
        <input type="hidden" name="mfaToken" value={token} />
        {nextPath !== "/" ? <input type="hidden" name="next" value={nextPath} /> : null}

        <div className="login-mfa-head">
          <span className="login-mfa-badge" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" className="login-mfa-badge-svg">
              <path
                d="M12 3 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-4z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <p className="login-mfa-title">{t(locale, "login.mfaTitle")}</p>
            <p className="login-mfa-body">{t(locale, "login.mfaBody")}</p>
          </div>
        </div>

        <div className="login-field">
          <label htmlFor="mfa-code" className="label">
            {t(locale, "common.mfaCode")}
          </label>
          <input
            id="mfa-code"
            className="field login-mfa-input font-mono"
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

        <Button type="submit" layout="full" className="login-submit" loading={mfaPending} loadingLabel={t(locale, "common.verifying")}>
          {t(locale, "common.verifyContinue")}
        </Button>
      </form>
    );
  }

  return (
    <form action={loginFormAction} className="login-form">
      {nextPath !== "/" ? <input type="hidden" name="next" value={nextPath} /> : null}

      <div className="login-field">
        <label htmlFor="identifier" className="label">
          {t(locale, "common.identifier")}
        </label>
        <input
          id="identifier"
          className="field"
          name="identifier"
          type="text"
          autoComplete="username"
          required
        />
      </div>

      <div className="login-field">
        <label htmlFor="password" className="label">
          {t(locale, "common.password")}
        </label>
        <div className="login-password-wrap">
          <input
            id="password"
            className="field login-password-input"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <PasswordToggle locale={locale} show={showPassword} onToggle={() => setShowPassword((value) => !value)} />
        </div>
      </div>

      <Button type="submit" layout="full" className="login-submit" loading={loginPending} loadingLabel={t(locale, "common.signingIn")}>
        {t(locale, "common.signIn")}
      </Button>
    </form>
  );
}
