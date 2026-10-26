import { useId, type ReactNode } from "react";
import styles from "./Switch.module.css";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Подпись слева */
  label: ReactNode;
  /** Пояснение под подписью */
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** Переключатель «вкл/выкл» с подписью: строка целиком нажимается; для скринридера — role="switch" */
export function Switch({ checked, onChange, label, description, disabled, className }: SwitchProps) {
  const id = useId();
  return (
    <label className={[styles.row, disabled && styles.disabled, className].filter(Boolean).join(" ")} htmlFor={id}>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </label>
  );
}
