import { Link } from "react-router-dom";
import type { EventStatus } from "@/entities/event";
import { ROUTES } from "@/shared/config";
import { ArrowLeftIcon } from "@/shared/ui";
import styles from "./EventEditor.module.css";

const STATUS: Record<EventStatus, { badge: string; note: string }> = {
  DRAFT: { badge: "Черновик", note: "Не опубликован в каталоге" },
  ACTIVE: { badge: "Опубликовано", note: "Видно в каталоге" },
  COMPLETED: { badge: "Завершено", note: "Изменить нельзя" },
};

export interface EditorHeaderProps {
  status: EventStatus;
  /** Ещё не сохраняли: «Новое событие» */
  isNew: boolean;
  /** Когда сохранили в этот раз: «· сохранено в 14:32» */
  savedAt: Date | null;
}

const timeOf = (d: Date) => d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

/** Шапка редактора: «← Мои события», раздел, заголовок, статус публикации и пояснение */
export function EditorHeader({ status, isNew, savedAt }: EditorHeaderProps) {
  const published = status !== "DRAFT";
  return (
    <header className={styles.header}>
      <Link to={ROUTES.organizerEvents} className={styles.back}>
        <ArrowLeftIcon />
        Мои события
      </Link>
      <p className={styles.eyebrow}>
        Кабинет организатора / {published ? "Редактирование" : isNew ? "Новое событие" : "Черновик"}
      </p>
      <h1 className={styles.title}>{published ? "Редактировать событие" : "Создать событие"}</h1>
      <p className={styles.status}>
        <span className={styles.badge}>{STATUS[status].badge}</span>
        <span className={styles.statusNote} aria-live="polite">
          {STATUS[status].note}
          {savedAt && ` · сохранено в ${timeOf(savedAt)}`}
        </span>
      </p>
      <p className={styles.lead}>
        {published
          ? "Событие уже в каталоге — изменения сразу увидят участники."
          : "Расскажите о встрече. До публикации событие видит только ваша команда."}
      </p>
      <p className={styles.requiredNote}>* Обязательные поля</p>
    </header>
  );
}
