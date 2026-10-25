import type { ReactNode } from "react";
import { InfoIcon } from "../icons";
import styles from "./Alert.module.css";

export interface AlertProps {
  /** error — красная (ошибка отправки формы), info — нейтральная подсказка */
  variant?: "error" | "info";
  children: ReactNode;
  className?: string;
}

/** Сообщение в блоке с иконкой; ошибка объявляется скринридером сразу (role="alert") */
export function Alert({ variant = "error", children, className }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={[styles.alert, styles[variant], className].filter(Boolean).join(" ")}
    >
      <InfoIcon className={styles.icon} width={18} height={18} />
      <div>{children}</div>
    </div>
  );
}
