import {
  useId,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronDownIcon, EyeIcon, EyeOffIcon } from "../icons";
import styles from "./Field.module.css";

interface FieldOwnProps {
  /** Подпись над полем */
  label?: ReactNode;
  /** Звёздочка у подписи и атрибут required */
  required?: boolean;
  /** Серая подсказка под полем */
  hint?: ReactNode;
  /** Текст ошибки: красная рамка, заменяет подсказку */
  error?: ReactNode;
  className?: string;
}

interface FieldProps extends FieldOwnProps {
  /** id поля - связывает подпись, подсказку и ошибку с полем */
  id: string;
  children: ReactElement;
}

/** Обёртка поля: подпись, само поле, подсказка или ошибка */
export function Field({ id, label, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              {" "}*
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <span id={`${id}-message`} className={styles.error} role="alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-message`} className={styles.hint}>
            {hint}
          </span>
        )
      )}
    </div>
  );
}

/** Общие aria-атрибуты и id для поля внутри Field */
function useFieldIds(id: string | undefined, hint: ReactNode, error: ReactNode) {
  const generated = useId();
  const fieldId = id ?? generated;
  return {
    fieldId,
    aria: {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": hint || error ? `${fieldId}-message` : undefined,
    },
  };
}

// ---------- Input ----------

/** md - 48px (формы), lg - 52px (поиск и фильтры каталога) */
export type FieldSize = "md" | "lg";

export interface InputProps extends FieldOwnProps, Omit<ComponentProps<"input">, "className" | "size"> {
  /** Иконка слева внутри поля (например, поиск) */
  icon?: ReactNode;
  /** Элемент справа внутри поля (например, кнопка «показать пароль») */
  suffix?: ReactNode;
  size?: FieldSize;
}

/** Однострочное поле, высота 48px: текст, число, email, пароль, дата */
export function Input({ label, required, hint, error, className, icon, suffix, size = "md", id, ...rest }: InputProps) {
  const { fieldId, aria } = useFieldIds(id, hint, error);
  const controlClasses = [styles.control, styles[size], error && styles.invalid, icon && styles.withIcon, suffix && styles.withSuffix];
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className={controlClasses.filter(Boolean).join(" ")}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <input id={fieldId} required={required} className={styles.input} {...aria} {...rest} />
        {suffix && <span className={styles.suffix}>{suffix}</span>}
      </div>
    </Field>
  );
}

// ---------- PasswordInput ----------

export type PasswordInputProps = Omit<InputProps, "type" | "suffix">;

/** Поле пароля с кнопкой «показать / скрыть» справа */
export function PasswordInput({ disabled, ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...rest}
      disabled={disabled}
      type={visible ? "text" : "password"}
      suffix={
        <button
          type="button"
          className={styles.reveal}
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}

// ---------- Select ----------

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FieldOwnProps, Omit<ComponentProps<"select">, "className" | "children" | "size"> {
  options: SelectOption[];
  /** Иконка слева внутри поля (например, календарь) */
  icon?: ReactNode;
  size?: FieldSize;
  /** Текст пустого варианта, пока ничего не выбрано */
  placeholder?: string;
}

/** Выпадающий список на нативном select (удобен на телефоне), высота 48px */
export function Select({
  label,
  required,
  hint,
  error,
  className,
  options,
  placeholder,
  icon,
  size = "md",
  id,
  ...rest
}: SelectProps) {
  const { fieldId, aria } = useFieldIds(id, hint, error);
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className={[styles.control, styles[size], error && styles.invalid, icon && styles.withIcon].filter(Boolean).join(" ")}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <select id={fieldId} required={required} className={[styles.input, styles.select].join(" ")} {...aria} {...rest}>
          {placeholder !== undefined && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className={styles.chevron} width={18} height={18} />
      </div>
    </Field>
  );
}

// ---------- Textarea ----------

export interface TextareaProps extends FieldOwnProps, Omit<ComponentProps<"textarea">, "className"> {}

/** Многострочное поле; растягивается по высоте вручную */
export function Textarea({ label, required, hint, error, className, id, rows = 4, ...rest }: TextareaProps) {
  const { fieldId, aria } = useFieldIds(id, hint, error);
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className={[styles.control, styles.multiline, error && styles.invalid].filter(Boolean).join(" ")}>
        <textarea id={fieldId} required={required} rows={rows} className={[styles.input, styles.textarea].join(" ")} {...aria} {...rest} />
      </div>
    </Field>
  );
}
