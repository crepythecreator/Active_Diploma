import type { ReactNode } from "react";
import { InfoIcon } from "../icons";
import styles from "./Alert.module.css";

export interface AlertProps {
  /** error — красная (ошибка отправки формы), info — нейтральная подсказка */
  variant?: "error" | "info";
  /** Своя иконка вместо «i» (например, галочка) */
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Сообщение в блоке с иконкой; ошибка объявляется скринридером сразу (role="alert") */
export function Alert({ variant = "error", icon, children, className }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={[styles.alert, styles[variant], className].filter(Boolean).join(" ")}
    >
      <span className={styles.icon}>{icon ?? <InfoIcon width={18} height={18} />}</span>
      <div>{children}</div>
    </div>
  );
}
