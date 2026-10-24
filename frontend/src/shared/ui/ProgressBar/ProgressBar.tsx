import styles from "./ProgressBar.module.css";

export interface ProgressBarProps {
  /** Заполнение в процентах, 0–100 (значения вне диапазона обрезаются) */
  value: number;
  className?: string;
  "aria-label"?: string;
}

/** Горизонтальная шкала: серая дорожка и синяя заливка со скруглёнными краями */
export function ProgressBar({ value, className, ...rest }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className={[styles.track, className].filter(Boolean).join(" ")}
      {...rest}
    >
      <div className={styles.fill} style={{ width: `${percent}%` }} />
    </div>
  );
}
