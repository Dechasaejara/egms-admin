"use client";

import { useActionState, useEffect } from "react";
import { changePasswordAction } from "@/lib/actions/auth";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { useActionToast } from "@/components/ui/useActionToast";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

export function ChangePasswordForm({ locale }: { locale: Locale }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, {});
  useActionToast({ locale, pending, state });

  useEffect(() => {
    if (state.navigateTo) completeLoginNavigation(state.navigateTo);
  }, [state.navigateTo]);

  const errorMessage = state.errorKey
    ? t(locale, state.errorKey)
    : state.error;

  return (
    <form action={formAction} className="login-form">
      <p className="login-auth-local-hint">{t(locale, "login.changePasswordBody")}</p>
      <div className="login-field">
        <label className="login-label" htmlFor="currentPassword">
          {t(locale, "login.currentPassword")}
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          className="field login-input"
          autoComplete="current-password"
          required
        />
      </div>
      <div className="login-field">
        <label className="login-label" htmlFor="newPassword">
          {t(locale, "login.newPassword")}
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          className="field login-input"
          autoComplete="new-password"
          required
        />
      </div>
      <div className="login-field">
        <label className="login-label" htmlFor="confirmPassword">
          {t(locale, "login.confirmPassword")}
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          className="field login-input"
          autoComplete="new-password"
          required
        />
      </div>
      {errorMessage ? (
        <p className="text-sm text-bad" role="alert">
          {errorMessage}
        </p>
      ) : null}
      <Button type="submit" layout="full" className="login-submit" loading={pending}>
        {t(locale, "login.changePasswordSubmit")}
      </Button>
    </form>
  );
}
