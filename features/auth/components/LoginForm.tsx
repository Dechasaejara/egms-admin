"use client";

import { useActionState, useEffect, useState } from "react";
import { LoginMfaIcon, LoginPasswordVisibilityIcon } from "@/features/auth/components/LoginIcons";
import { loginAction, mfaAction } from "@/features/auth/actions";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { useActionToast } from "@/components/ui/useActionToast";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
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
      <LoginPasswordVisibilityIcon visible={show} />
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

  useEffect(() => {
    const target = loginState.navigateTo ?? mfaState.navigateTo;
    if (target) completeLoginNavigation(target);
  }, [loginState.navigateTo, mfaState.navigateTo]);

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
            <LoginMfaIcon />
          </span>
          <div>
            <p className="login-mfa-title">{t(locale, "login.mfaTitle")}</p>
            <p className="login-mfa-body">{t(locale, "login.mfaBody")}</p>
          </div>
        </div>

        <div className="login-field">
          <TextField
            id="mfa-code"
            className="login-mfa-input font-mono"
            label={t(locale, "common.mfaCode")}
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
          className="login-submit"
          loading={mfaPending}
          loadingLabel={t(locale, "common.verifying")}
        >
          {t(locale, "common.verifyContinue")}
        </Button>
      </form>
    );
  }

  return (
    <form action={loginFormAction} className="login-form">
      {nextPath !== "/" ? <input type="hidden" name="next" value={nextPath} /> : null}

      <div className="login-field">
        <TextField
          id="identifier"
          className="login-input"
          label={t(locale, "common.identifier")}
          name="identifier"
          type="text"
          autoComplete="username"
          required
        />
      </div>

      <div className="login-field">
        <div className="login-password-wrap">
          <TextField
            id="password"
            className="login-password-input"
            label={t(locale, "common.password")}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <PasswordToggle
            locale={locale}
            show={showPassword}
            onToggle={() => setShowPassword((value) => !value)}
          />
        </div>
      </div>

      <Button
        type="submit"
        layout="full"
        className="login-submit"
        loading={loginPending}
        loadingLabel={t(locale, "common.signingIn")}
      >
        {t(locale, "common.signIn")}
      </Button>
    </form>
  );
}