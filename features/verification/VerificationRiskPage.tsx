import "server-only";

import { redirect } from "next/navigation";
import { VERIFICATION_RISK_REDIRECT } from "@/features/verification/schemas";

export function VerificationRiskPage(): never {
  redirect(VERIFICATION_RISK_REDIRECT);
}
