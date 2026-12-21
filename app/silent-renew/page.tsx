import { SilentRenewClient } from "@/components/auth/SilentRenewClient";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

/** OIDC silent renew target (auth.md) — loaded in a hidden iframe by oidc-client-ts. */
export default function SilentRenewPage() {
  return (
    <div className="login-shell login-shell-minimal" aria-hidden>
      <SilentRenewClient />
    </div>
  );
}
