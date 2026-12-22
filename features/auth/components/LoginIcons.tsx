import { NavIcon } from "@dechasaejara/react";
import { NavIcon as NavIconExtended } from "@/components/layout/NavIcon";

const FEATURE_NAV_ICON = {
  governance: "file",
  operators: "users",
  platform: "settings",
} as const;

export type LoginFeatureKind = keyof typeof FEATURE_NAV_ICON;

export function LoginFeatureIcon({ kind }: { kind: LoginFeatureKind }) {
  return <NavIcon name={FEATURE_NAV_ICON[kind]} className="login-feature-svg" />;
}

export function LoginShieldIcon() {
  return <NavIcon name="shield" className="login-security-icon-svg" />;
}

export function LoginKeyIcon() {
  return <NavIcon name="users" className="login-key-icon" />;
}

export function LoginArrowForwardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="login-arrow-forward-icon"
      aria-hidden
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function LoginAlertIcon() {
  return <NavIcon name="alert" className="login-alert-svg" />;
}

export function LoginMfaIcon() {
  return <NavIcon name="shield" className="login-mfa-badge-svg" />;
}

export function LoginPasswordVisibilityIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return <NavIcon name="eye" className="login-password-icon" />;
  }
  return <NavIconExtended name="eyeOff" className="login-password-icon" />;
}