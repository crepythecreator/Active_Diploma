import type { ReactNode } from "react";
import styles from "./FormCard.module.css";

export interface FormCardProps {
  title: ReactNode;
  /** Пояснение под заголовком */
  description?: ReactNode;
  children: ReactNode;
  /** Строка под формой, например «Нет аккаунта? Зарегистрироваться» */
  footer?: ReactNode;
  /** Ширина карточки: sm — 440px (вход), md — 560px (регистрация) */
  size?: "sm" | "md";
  className?: string;
}

/** Карточка с формой по центру страницы: вход, регистрация и подобные короткие формы */
export function FormCard({ title, description, children, footer, size = "sm", className }: FormCardProps) {
  return (
    <section className={[styles.card, styles[size], className].filter(Boolean).join(" ")}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      {children}
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </section>
  );
}
