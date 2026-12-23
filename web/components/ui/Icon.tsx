/** A 24×24 line icon in the site's style. Pass the SVG's inner shapes as children. */
export function Icon({ children, className, strokeWidth = 2 }: { children: React.ReactNode; className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export const ArrowRight = () => (
  <Icon strokeWidth={2.2}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);
export const ArrowLeft = () => (
  <Icon strokeWidth={2.2}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);
