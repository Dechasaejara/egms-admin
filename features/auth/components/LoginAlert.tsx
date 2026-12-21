import { LoginAlertIcon } from "@/features/auth/components/LoginIcons";
import type { ReactNode } from "react";

export function LoginAlert({ children }: { children: ReactNode }) {
  return (
    <div className="login-alert" role="alert">
      <span className="login-alert-icon" aria-hidden>
        <LoginAlertIcon />
      </span>
      <div>{children}</div>
    </div>
  );
}
