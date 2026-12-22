"use client";

import { useActionState, useEffect } from "react";
import { changePasswordAction } from "@/features/auth/actions";
import { completeLoginNavigation } from "@/lib/auth/complete-login-navigation";
import { useActionToast } from "@/components/ui/useActionToast";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { t, type Locale } from "@/lib/i18n";

export function ChangePasswordForm({ locale }: { locale: Locale }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, {});
  useActionToast({ locale, pending, state });

  useEffect(() => {
    if (state.navigateTo) completeLoginNavigation(state.navigateTo);
  }, [state.navigateTo]);

  const errorMessage = state.errorKey ? t(locale, state.errorKey) : state.error;

  return (
    <form action={formAction} className="login-form">
      <p className="login-auth-local-hint">{t(locale, "login.changePasswordBody")}</p>
      <div className="login-field">
        <TextField
          id="currentPassword"
          className="login-input"
          label={t(locale, "login.currentPassword")}
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <div className="login-field">
        <TextField
          id="newPassword"
          className="login-input"
          label={t(locale, "login.newPassword")}
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>
      <div className="login-field">
        <TextField
          id="confirmPassword"
          className="login-input"
          label={t(locale, "login.confirmPassword")}
          name="confirmPassword"
          type="password"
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