import { redirect } from "next/navigation";

export default function VerificationRiskRedirectPage() {
  redirect("/compliance-rules?category=VERIFICATION");
}
