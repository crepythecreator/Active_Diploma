import type { ReactNode } from "react";
import styles from "./PageTitle.module.css";

export interface PageTitleProps {
  /** Строка над заголовком: «Личный кабинет / Осень 2026» */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Пояснение под заголовком */
  description?: ReactNode;
  /** Кнопки справа (на узком — под текстом) */
  actions?: ReactNode;
  className?: string;
}

/** Заголовок страницы: надзаголовок, крупный h1, пояснение и действия. Раскладка — по ширине блока (720px) */
export function PageTitle({ eyebrow, title, description, actions, className }: PageTitleProps) {
  return (
    <header className={[styles.root, className].filter(Boolean).join(" ")}>
      <div className={styles.layout}>
        <div className={styles.text}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}
