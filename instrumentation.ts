export async function onRequestError(
  error: Error & { digest?: string },
  request: { path: string; method: string },
) {
  const digest = error.digest ?? "n/a";
  console.error(
    `[egms-admin] RSC error digest=${digest} ${request.method} ${request.path}: ${error.message}`,
    error.stack,
  );
}
