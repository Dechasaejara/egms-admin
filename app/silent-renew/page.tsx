import { SilentRenewClient } from "@/components/auth/SilentRenewClient";

/** OIDC silent renew target (auth.md) — loaded in a hidden iframe by oidc-client-ts. */
export default function SilentRenewPage() {
  return (
    <div className="login-shell login-shell-minimal" aria-hidden>
      <SilentRenewClient />
    </div>
  );
}
