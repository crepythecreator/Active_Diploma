import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Chip.module.css";

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Выбран: синяя заливка */
  selected?: boolean;
  children: ReactNode;
}

/** Фильтр-«таблетка» высотой 36px; выбранный — синий */
export function Chip({ selected = false, className, type = "button", children, ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[styles.chip, selected && styles.selected, className].filter(Boolean).join(" ")}
      {...rest}
    >
      <span className={styles.label}>{children}</span>
      <span className={styles.ghost} aria-hidden="true">
        {children}
      </span>
    </button>
  );
}

export interface ChipGroupProps<T extends string> {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  /** Подпись группы для скринридеров */
  label: string;
  className?: string;
}

/** Набор чипов с выбором одного значения; переносится на новую строку, если не помещается */
export function ChipGroup<T extends string>({ options, value, onChange, label, className }: ChipGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className={[styles.group, className].filter(Boolean).join(" ")}>
      {options.map((o) => (
        <Chip key={o.value} selected={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}
