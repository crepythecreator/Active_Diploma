import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

// primary — синяя заливка, outline — прозрачная с обводкой,
// white — белая заливка с обводкой, ghost — полностью прозрачная
export type ButtonVariant = "primary" | "outline" | "white" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Иконка справа от текста, например <ArrowUpRightIcon /> */
  rightIcon?: ReactNode;
  /** Растянуть на всю ширину контейнера */
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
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
      <span>{children}</span>
      {rightIcon && <span className={styles.icon}>{rightIcon}</span>}
    </button>
  );
}
