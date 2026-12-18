const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16.5 20.5 21" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  filter: <path d="M4 5h16l-6.5 8v5l-3 1.5v-6.5L4 5z" />,
  columns: (
    <>
      <rect x="4" y="5" width="6" height="14" rx="1" />
      <rect x="14" y="5" width="6" height="14" rx="1" />
    </>
  ),
  rows: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="9" cy="7" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="11" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.2-5.5" />
      <path d="M20 4v5h-5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="M8 11l4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="11" height="11" rx="1.5" />
      <path d="M6 16V6.5A1.5 1.5 0 0 1 7.5 5H16" />
    </>
  ),
  print: (
    <>
      <path d="M7 9V4h10v5" />
      <path d="M6 13h12v7H6z" />
      <path d="M17 13h2.5v-3H4.5v3H7" />
    </>
  ),
  file: (
    <>
      <path d="M7 4h7l5 5v11H7V4z" />
      <path d="M14 4v5h5" />
    </>
  ),
  excel: (
    <>
      <path d="M7 4h7l5 5v11H7V4z" />
      <path d="M14 4v5h5" />
      <path d="M9 13.5 11.2 16 9 18.5" />
      <path d="M15 13.5 12.8 16 15 18.5" />
    </>
  ),
  pdf: (
    <>
      <path d="M7 4h7l5 5v11H7V4z" />
      <path d="M14 4v5h5" />
      <path d="M9 17.5v-4h1.3a1.3 1.3 0 0 1 0 2.6H9" />
      <path d="M13 13.5h1.6a1.2 1.2 0 0 1 0 2.4H13v1.6" />
    </>
  ),
  check: <path d="M5 12.5 9.5 17 19 7.5" />,
  bell: (
    <>
      <path d="M12 4.5a3.5 3.5 0 0 0-3.5 3.5v2.1c0 .8-.3 1.6-.9 2.2L6.5 14.8V16h11v-1.2l-1.1-1.5a3 3 0 0 1-.9-2.2V8a3.5 3.5 0 0 0-3.5-3.5z" />
      <path d="M10.5 18a1.5 1.5 0 0 0 3 0" />
    </>
  ),
  sort: (
    <>
      <path d="M8.5 9.5 12 6l3.5 3.5" />
      <path d="M8.5 14.5 12 18l3.5-3.5" />
    </>
  ),
  sortAsc: <path d="M8.5 15 12 9l3.5 6" />,
  sortDesc: <path d="M8.5 9 12 15l3.5-6" />,
  first: (
    <>
      <path d="M18 6l-6 6 6 6" />
      <path d="M8 6v12" />
    </>
  ),
  prev: <path d="M14 6l-6 6 6 6" />,
  next: <path d="M10 6l6 6-6 6" />,
  last: (
    <>
      <path d="M6 6l6 6-6 6" />
      <path d="M16 6v12" />
    </>
  ),
  empty: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 9h8M8 13h5" />
    </>
  ),
  chevron: <path d="M8 10l4 4 4-4" />,
  view: (
    <>
      <path d="M3 12s3.6-6.5 9-6.5S21 12 21 12s-3.6 6.5-9 6.5S3 12 3 12z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  edit: (
    <>
      <path d="M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5z" />
      <path d="M13.2 7.3l3.5 3.5" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="6" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.35" fill="currentColor" stroke="none" />
    </>
  ),
  comfort: (
    <>
      <path d="M5 7h14" />
      <path d="M5 12h14" />
      <path d="M5 17h14" />
    </>
  ),
  dense: (
    <>
      <path d="M5 6h14" />
      <path d="M5 9.5h14" />
      <path d="M5 13h14" />
      <path d="M5 16.5h14" />
    </>
  ),
} as const;

export type GridIconName = keyof typeof ICONS;

export function GridIcon({
  name,
  className = "",
}: {
  name: GridIconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={["agency-data-grid-icon", className].filter(Boolean).join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}
