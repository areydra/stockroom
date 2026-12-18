import type { ReactNode } from "react";

export type IconName =
  | "search"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "close"
  | "check"
  | "table"
  | "grid"
  | "plus"
  | "pencil"
  | "eye"
  | "trash"
  | "alert"
  | "filters"
  | "sort";

export type IconProps = {
  name: IconName;
  className?: string;
};

export function Icon({ name, className = "size-6" }: IconProps) {
  const iconContent: Record<IconName, ReactNode> = {
    search: (
      <>
        <circle
          cx="11"
          cy="11"
          r="7"
        />
        <path d="M16.5 16.5 21 21" />
      </>
    ),
    "chevron-down": <path d="m6 9 6 6 6-6" />,
    "chevron-left": <path d="m15 6-6 6 6 6" />,
    "chevron-right": <path d="m9 6 6 6-6 6" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    check: <path d="m5 12.5 4.5 4.5L19 7" />,
    table: (
      <>
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2"
        />
        <path d="M3 10h18M9 10v9" />
      </>
    ),
    grid: (
      <>
        <rect
          x="3"
          y="3"
          width="7"
          height="7"
          rx="1"
        />
        <rect
          x="14"
          y="3"
          width="7"
          height="7"
          rx="1"
        />
        <rect
          x="3"
          y="14"
          width="7"
          height="7"
          rx="1"
        />
        <rect
          x="14"
          y="14"
          width="7"
          height="7"
          rx="1"
        />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    pencil: <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle
          cx="12"
          cy="12"
          r="3"
        />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="m6 6 1 14h10l1-14" />
        <path d="M10 11v6M14 11v6" />
      </>
    ),
    alert: (
      <>
        <circle
          cx="12"
          cy="12"
          r="9"
        />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </>
    ),
    filters: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
        <circle
          cx="9"
          cy="6"
          r="2"
        />
        <circle
          cx="15"
          cy="12"
          r="2"
        />
        <circle
          cx="9"
          cy="18"
          r="2"
        />
      </>
    ),
    sort: (
      <>
        <path d="M8 4v16M4 8l4-4 4 4" />
        <path d="M16 20V4M12 16l4 4 4-4" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {iconContent[name]}
    </svg>
  );
}
