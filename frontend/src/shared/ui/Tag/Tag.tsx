import type { ReactNode } from "react";
import styles from "./Tag.module.css";

export interface TagProps {
  /** accent - голубая (категория), light - белая (поверх фото), muted - серая (на белом) */
  variant?: "accent" | "light" | "muted";
  children: ReactNode;
  className?: string;
}

/** Небольшая метка: категория события, формат и длительность */
export function Tag({ variant = "accent", children, className }: TagProps) {
  return <span className={[styles.tag, styles[variant], className].filter(Boolean).join(" ")}>{children}</span>;
}
