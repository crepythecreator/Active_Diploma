import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import styles from "./Button.module.css";

// primary - синяя заливка, outline - прозрачная с обводкой,
// white - белая заливка с обводкой, ghost - полностью прозрачная, text - синий текст без полей («Сохранить черновик»)
export type ButtonVariant = "primary" | "outline" | "white" | "ghost" | "text";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Иконка слева от текста: «← Назад», «+ Добавить» */
  leftIcon?: ReactNode;
  /** Иконка справа от текста, например <ArrowUpRightIcon /> */
  rightIcon?: ReactNode;
  /** Растянуть на всю ширину контейнера */
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const classes = [styles.button, styles[variant], fullWidth && styles.fullWidth, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...rest}>
      {leftIcon && <span className={styles.icon}>{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className={styles.icon}>{rightIcon}</span>}
    </button>
  );
}

export interface ButtonLinkProps extends Omit<LinkProps, "className"> {
  variant?: ButtonVariant;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
}

/** Ссылка (React Router), оформленная как кнопка: те же варианты и размеры */
export function ButtonLink({ variant = "primary", rightIcon, fullWidth = false, className, children, ...rest }: ButtonLinkProps) {
  const classes = [styles.button, styles.link, styles[variant], fullWidth && styles.fullWidth, className]
    .filter(Boolean)
    .join(" ");
  return (
    <Link className={classes} {...rest}>
      <span>{children}</span>
      {rightIcon && <span className={styles.icon}>{rightIcon}</span>}
    </Link>
  );
}
