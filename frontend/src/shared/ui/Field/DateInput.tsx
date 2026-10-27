import { useId, type ComponentProps, type ReactNode } from "react";
import { formatFullDate } from "@/shared/lib";
import { ChevronDownIcon } from "../icons";
import { Field } from "./Field";
import styles from "./Field.module.css";

export interface DateInputProps
  extends Omit<ComponentProps<"input">, "className" | "type" | "value" | "onChange" | "size" | "placeholder"> {
  label?: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  /** «2026-11-07»; пусто - не выбрано */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Как показать дату; по умолчанию «7 ноября 2026, суббота» */
  formatValue?: (value: string) => string;
}

/**
 * Дата как выпадающий список: в поле - «7 ноября 2026, суббота», по нажатию - системный календарь
 * (на телефоне - родной выбор даты). Внутри прозрачный <input type="date"> поверх всего поля.
 */
export function DateInput({
  label,
  required,
  hint,
  error,
  className,
  value,
  onChange,
  placeholder = "Выберите дату",
  formatValue = (v) => formatFullDate(`${v}T00:00`),
  id,
  ...rest
}: DateInputProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const openPicker = (input: HTMLInputElement) => {
    try {
      input.showPicker();
    } catch {
      // Старые браузеры: остаётся ввод с клавиатуры
    }
  };

  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className={[styles.control, styles.dateControl, error && styles.invalid].filter(Boolean).join(" ")}>
        <span className={[styles.dateValue, !value && styles.datePlaceholder].filter(Boolean).join(" ")} aria-hidden="true">
          {value ? formatValue(value) : placeholder}
        </span>
        <input
          id={fieldId}
          type="date"
          required={required}
          className={styles.dateNative}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${fieldId}-message` : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => openPicker(e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker(e.currentTarget);
            }
          }}
          {...rest}
        />
        <ChevronDownIcon className={styles.chevron} width={18} height={18} />
      </div>
    </Field>
  );
}
