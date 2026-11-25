let inflightKey = "";
let inflight: Promise<unknown> | null = null;

export function resetOidcCallbackInflight() {
  inflight = null;
  inflightKey = "";
}

export function runOidcCallbackOnce<T>(
  key: string,
  run: () => Promise<T>,
): Promise<T> {
  if (inflight && inflightKey === key) {
    return inflight as Promise<T>;
  }
  inflightKey = key;
  const promise = run().finally(() => {
    if (inflightKey === key) {
      inflight = null;
      inflightKey = "";
    }
  });
  inflight = promise;
  return promise;
}
