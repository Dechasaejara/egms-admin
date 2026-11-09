export function dotCodePageHref(options: {
  stamp?: string;
  job?: string;
  markPage?: number;
}) {
  const params = new URLSearchParams();
  const stamp = options.stamp?.trim() ?? "";
  const job = options.job?.trim() ?? "";
  const markPage = options.markPage ?? 1;
  if (job) params.set("job", job);
  if (stamp) params.set("stamp", stamp);
  if (markPage > 1) params.set("markPage", String(markPage));
  const query = params.toString();
  return query ? `/stamps/dot-code?${query}` : "/stamps/dot-code";
}
