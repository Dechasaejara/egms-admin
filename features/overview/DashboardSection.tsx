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
    <div className={`ui-section-head dashboard-section-head ${className}`.trim()}>
      {eyebrow ? <p className="ui-section-eyebrow">{eyebrow}</p> : null}
      <h2 className="ui-section-title">{title}</h2>
      {description ? <p className="ui-section-desc">{description}</p> : null}
    </div>
  );
}
