import type { CSSProperties } from "react";
import styles from "./Skeleton.module.css";

export interface SkeletonProps {
  /** Ширина: число — px, строка — любое CSS-значение («60%») */
  width?: number | string;
  height?: number | string;
  /** Скругление; по умолчанию 6px */
  radius?: number | string;
  className?: string;
}

/** Заглушка на время загрузки: блок с переливом в размер будущего содержимого — страница не прыгает */
export function Skeleton({ width, height = 16, radius, className }: SkeletonProps) {
  const style: CSSProperties = { width, height, borderRadius: radius };
  return <span className={[styles.skeleton, className].filter(Boolean).join(" ")} style={style} aria-hidden="true" />;
}
