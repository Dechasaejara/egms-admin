import { Spinner } from "@/components/ui/Feedback";

export default function LoginLoading() {
  return (
    <div className="login-callback" role="status" aria-live="polite">
      <Spinner className="spinner login-callback-spinner" />
    </div>
  );
}
