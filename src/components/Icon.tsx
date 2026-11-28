type IconName =
  | "logo"
  | "template"
  | "grid"
  | "sun"
  | "moon"
  | "help"
  | "more"
  | "export"
  | "import"
  | "close"
  | "check"
  | "chevron"
  | "trash"
  | "box"
  | "fit"
  | "file";

const paths: Record<IconName, React.ReactNode> = {
  logo: (
    <>
      <rect x="1.5" y="2" width="6.5" height="5" rx="1.2" fill="currentColor" stroke="none" />
      <rect
        x="1.5"
        y="9"
        width="6.5"
        height="5"
        rx="1.2"
        fill="currentColor"
        stroke="none"
        opacity="0.7"
      />
      <circle cx="12" cy="8" r="2.4" fill="currentColor" stroke="none" />
      <path d="M8 4.5h1.6M8 11.5h1.6" strokeWidth="1.6" />
    </>
  ),
  template: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1.1" />
      <rect x="9" y="2" width="5" height="5" rx="1.1" />
      <rect x="2" y="9" width="5" height="5" rx="1.1" />
      <rect x="9" y="9" width="5" height="5" rx="1.1" />
    </>
  ),
  grid: (
    <>
      <path d="M2 6h12M2 10h12M6 2v12M10 2v12" />
    </>
  ),
  sun: (
    <>
      <circle cx="8" cy="8" r="2.7" />
      <path d="M8 1.6v1.4M8 13v1.4M14.4 8H13M3 8H1.6M12.5 3.5l-1 1M4.5 11.5l-1 1M12.5 12.5l-1-1M4.5 4.5l-1-1" />
    </>
  ),
  moon: (
    <path d="M13.2 9.6A5.7 5.7 0 0 1 6.4 2.8a5.7 5.7 0 1 0 6.8 6.8Z" />
  ),
  help: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.2 6.1a1.85 1.85 0 1 1 2.55 1.72c-.45.2-.75.55-.75 1.03v.3" />
      <circle cx="8" cy="12" r="0.65" fill="currentColor" stroke="none" />
    </>
  ),
  more: (
    <>
      <circle cx="3.2" cy="8" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12.8" cy="8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  export: (
    <>
      <path d="M8 10V2.4M5.2 5.2 8 2.4l2.8 2.8" />
      <path d="M2.5 10.2v2.3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2.3" />
    </>
  ),
  import: (
    <>
      <path d="M8 2.4V10M5.2 7.2 8 10l2.8-2.8" />
      <path d="M2.5 10.2v2.3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2.3" />
    </>
  ),
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  check: <path d="M3.2 8.4 6.4 11.6 12.8 4.8" />,
  chevron: <path d="M4 6.2 8 10.2 12 6.2" />,
  trash: (
    <>
      <path d="M2.6 4.4h10.8M6 4.4V2.8h4v1.6" />
      <path d="M4.1 4.4l.7 8.2a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.7-8.2" />
    </>
  ),
  box: <rect x="2.5" y="2.5" width="11" height="11" rx="2" />,
  fit: (
    <>
      <path d="M2.5 6V3.5a1 1 0 0 1 1-1H6M10 2.5h2.5a1 1 0 0 1 1 1V6M13.5 10v2.5a1 1 0 0 1-1 1H10M6 13.5H3.5a1 1 0 0 1-1-1V10" />
    </>
  ),
  file: (
    <>
      <path d="M4 2h5l3 3v9H4z" />
      <path d="M9 2v3h3" />
    </>
  ),
};

export function Icon({
  name,
  size = 16,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

export type { IconName };
