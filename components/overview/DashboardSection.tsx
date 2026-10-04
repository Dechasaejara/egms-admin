export function DashboardSection({
  title,
  description,
  eyebrow,
  className = "",
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={`dashboard-section-head ${className}`.trim()}>
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{eyebrow}</p>
      ) : null}
      <h2 className={`font-semibold text-ink ${eyebrow ? "mt-1" : ""} text-base sm:text-lg`}>
        {title}
      </h2>
      {description ? <p className="mt-1 max-w-3xl text-sm text-ink-soft">{description}</p> : null}
    </div>
  );
}
