import type { SVGProps } from "react";

/** Сортировка: стрелка вниз и убывающие полоски */
export function SortIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M6.3 11.2L3.7 13.8 1 11.2M3.7 13.8V3.2M6.3 3.2H13M6.3 5.8H11M6.3 8.5H9" />
    </svg>
  );
}
