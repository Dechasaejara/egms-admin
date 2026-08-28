export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="card px-6 py-12 text-center">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-soft">{body}</p>
    </div>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{message}</p>
  );
}

export function OkText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">{message}</p>
  );
}
