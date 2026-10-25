import type { SVGProps } from "react";

export function SparkleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M10 3.5l1.6 4.9a3 3 0 0 0 1.9 1.9l4.9 1.6-4.9 1.6a3 3 0 0 0-1.9 1.9L10 20.3l-1.6-4.9a3 3 0 0 0-1.9-1.9L1.6 11.9l4.9-1.6a3 3 0 0 0 1.9-1.9z" />
      <path d="M19 2.5v4M17 4.5h4M19.5 16.5v3M18 18h3" strokeLinecap="round" />
    </svg>
  );
}
