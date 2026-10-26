import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "@/shared/ui";
import styles from "./EventPage.module.css";

export interface EventPageLayoutProps {
  back: { to: string; label: string };
  eyebrow: string;
  /** Справа сверху: статус публикации (организатору) */
  status?: ReactNode;
  /** Под строкой «назад»: заголовок и вкладки (итоги завершённого) */
  intro?: ReactNode;
  article: ReactNode;
  /** Без колонки — содержимое во всю ширину */
  aside?: ReactNode;
  /** На узком экране колонку показать первой (организатору важнее управление и участники) */
  asideFirst?: boolean;
  /** Под всем — например, прилипающая панель записи на телефоне */
  footer?: ReactNode;
}

/** Страница события: строка «← назад · раздел · статус», слева событие, справа своя колонка (ПК от 1000px) */
export function EventPageLayout({ back, eyebrow, status, intro, article, aside, asideFirst = false, footer }: EventPageLayoutProps) {
  return (
    <div className={styles.root}>
      <div className={styles.top}>
        <Link to={back.to} className={styles.back}>
          <ArrowLeftIcon />
          {back.label}
        </Link>
        <span className={styles.eyebrow}>{eyebrow}</span>
        {status && <span className={styles.status}>{status}</span>}
      </div>
      {intro}
      {aside ? (
        <div className={[styles.grid, asideFirst && styles.asideFirst].filter(Boolean).join(" ")}>
          <div className={styles.main}>{article}</div>
          <aside className={styles.aside}>{aside}</aside>
        </div>
      ) : (
        article
      )}
      {footer}
    </div>
  );
}
