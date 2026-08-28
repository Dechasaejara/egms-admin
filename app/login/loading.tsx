import { PageSkeleton } from "@/components/ui/QueryState";

export default function LoginLoading() {
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <PageSkeleton />
      </div>
    </div>
  );
}
