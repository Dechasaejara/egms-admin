import type { ReactNode } from "react";

const ICONS: Record<string, ReactNode> = {
  overview: (
    <>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10.5V20h4v-6h4v6h4v-9.5" />
    </>
  ),
  org: (
    <>
      <path d="M4 21V7h10v14H4z" />
      <path d="M14 11h6v10h-6" />
      <path d="M7 11h2M7 15h2M7 19h2M11 11h2M11 15h2M11 19h2" />
    </>
  ),
  facility: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V9l7-5 7 5v12" />
      <path d="M10 21v-6h4v6" />
      <path d="M9 12h.01M15 12h.01" />
    </>
  ),
  product: (
    <>
      <path d="M12 3 4.5 7.5v9L12 21l7.5-4.5v-9L12 3z" />
      <path d="M12 3v18M4.5 7.5 12 12l7.5-4.5" />
    </>
  ),
  license: (
    <>
      <path d="M7 3h8l4 4v14H7V3z" />
      <path d="M15 3v4h4M9 13h6M9 17h4" />
    </>
  ),
  stamp: (
    <>
      <path d="M12 3a5 5 0 0 1 3 9.1V14H9v-1.9A5 5 0 0 1 12 3z" />
      <path d="M8 17h8v4H8z" />
    </>
  ),
  inventory: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <path d="M8 7v10" />
    </>
  ),
  line: <path d="M4 16l5-5 4 3 7-8" />,
  uid: (
    <>
      <path d="M5 7V5h2M17 5h2v2M19 17v2h-2M7 19H5v-2" />
      <path d="M8 12h8M12 8v8" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <path d="M10 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
      <path d="M20 21v-2a3.5 3.5 0 0 0-2.5-3.35" />
      <path d="M16 3.13a3 3 0 0 1 0 5.74" />
    </>
  ),
  audit: (
    <>
      <path d="M8 4h8v3H8z" />
      <path d="M6 7h12v13H6z" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),
  ref: <path d="M5 4h11a2 2 0 0 1 2 2v15l-7-3-7 3V6a2 2 0 0 1 2-2z" />,
  report: (
    <>
      <path d="M5 19V10M10 19V5M15 19v-6" />
      <path d="M4 19h16" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="M11 6 5 12l6 6" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  qr: (
    <>
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
      <path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" />
    </>
  ),
  gauge: (
    <>
      <path d="M12 20a8 8 0 1 1 8-8" />
      <path d="M12 12l4-3" />
    </>
  ),
  percent: (
    <>
      <path d="M19 5 5 19" />
      <circle cx="7.5" cy="7.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
    </>
  ),

  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  collapse: (
    <>
      <path d="M15 6l-6 6 6 6" />
      <path d="M5 5v14" />
    </>
  ),
  expand: (
    <>
      <path d="M9 6l6 6-6 6" />
      <path d="M19 5v14" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  signout: (
    <>
      <path d="M10 7V5a2 2 0 0 1 2-2h7v18h-7a2 2 0 0 1-2-2v-2" />
      <path d="M4 12h11" />
      <path d="M8 8l-4 4 4 4" />
    </>
  ),
  theme: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M4.2 6.2l1.4 1.4M18.4 16.4l1.4 1.4M3 12h2M19 12h2M4.2 17.8l1.4-1.4M18.4 7.6l1.4-1.4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </>
  ),
  moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18" />
      <path d="M12 3a14 14 0 0 0 0 18" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  phone: (
    <>
      <path d="M8 3h3l1.5 4-2 1.5a12 12 0 0 0 5 5L17 12l4 1.5V17a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-2z" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.25" />
    </>
  ),
  record: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 12h8M8 15h5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v6c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6l-7-3z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5z" />
    </>
  ),
  check: <path d="M5 12.5 10 17.5 19 7" />,
  refresh: (
    <>
      <path d="M21 12a9 9 0 1 1-2.2-5.8" />
      <path d="M21 4v5h-5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M10.6 10.6a2.5 2.5 0 1 0 3.5 3.5" />
      <path d="M6.7 6.7C4.6 8.1 3 10.2 2 12s3.5 7 10 7c1.8 0 3.4-.4 4.9-1.1" />
      <path d="M17.3 17.3C19.4 15.9 21 13.8 22 12s-3.5-7-10-7c-1.3 0-2.5.2-3.6.6" />
      <path d="M2 2l20 20" />
    </>
  ),
};

export function NavIcon({
  name,
  className = "ui-icon",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {ICONS[name] ?? ICONS.overview}
    </svg>
  );
}
