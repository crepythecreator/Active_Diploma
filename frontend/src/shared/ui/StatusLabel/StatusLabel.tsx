import type { ReactNode } from "react";
import { CheckCircleIcon, ClockIcon, XCircleIcon } from "../icons";
import styles from "./StatusLabel.module.css";

export type StatusKind = "confirmed" | "pending" | "rejected";

// Текст и иконка зашиты в компонент: статусы одинаковые во всём интерфейсе
const STATUSES: Record<StatusKind, { label: string; icon: ReactNode }> = {
  confirmed: { label: "Подтверждено", icon: <CheckCircleIcon /> },
  pending: { label: "В обработке", icon: <ClockIcon /> },
  rejected: { label: "Не подтверждено", icon: <XCircleIcon /> },
};

export interface StatusLabelProps {
  /** confirmed — зелёный, pending — синий, rejected — красный */
  status: StatusKind;
  className?: string;
}

/** Статус с иконкой слева: «✓ Подтверждено», «◷ В обработке», «✕ Не подтверждено» */
export function StatusLabel({ status, className }: StatusLabelProps) {
  const { label, icon } = STATUSES[status];
  return (
    <span className={[styles.status, styles[status], className].filter(Boolean).join(" ")}>
      <span className={styles.icon}>{icon}</span>
      {label}
    </span>
  );
}
