import { useId, type ReactNode } from "react";
import { CheckIcon } from "../icons";
import styles from "./Checkbox.module.css";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Подпись справа; может содержать ссылку */
  label: ReactNode;
  /** Звёздочка у подписи и атрибут required */
  required?: boolean;
  /** Текст ошибки под подписью; рамка отметки - красная */
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  className?: string;
}

/**
 * Флажок с подписью: нажимается и отметка, и текст. Нативный input - для клавиатуры и экранных дикторов
 * (aria-invalid и описание ошибки - на нём), видимая отметка нарисована поверх.
 */
export function Checkbox({ checked, onChange, label, required, error, disabled, name, className }: CheckboxProps) {
  const id = useId();
  return (
    <div className={[styles.root, error && styles.invalid, disabled && styles.disabled, className].filter(Boolean).join(" ")}>
      <label className={styles.row} htmlFor={id}>
        <input
          id={id}
          name={name}
          type="checkbox"
          className={styles.input}
          checked={checked}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className={styles.mark} aria-hidden="true">
          {checked && <CheckIcon width={12} height={12} />}
        </span>
        <span className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              {" "}*
            </span>
          )}
        </span>
      </label>
      {error && (
        <span id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
